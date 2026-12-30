import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// 正本。走査本体は `# >>> pii-scan` と `# <<< pii-scan` の間に置き、下の全コピーをこれとバイト単位で一致させる。
const CANONICAL = '.claude/rules/no-absolute-paths.md';

// 同じ走査を収録する文書と、収録する走査の個数
const SOURCES: readonly (readonly [source: string, scans: number])[] = [
  [CANONICAL, 1],
  ['.gemini/rules/no-absolute-paths.md', 1],
  ['.gemini/skills/markdown-formatter/SKILL.md', 1],
  ['.claude/skills/markdown-formatter/SKILL.md', 1],
  ['.agents/skills/markdown-formatter/SKILL.md', 1],
  ['.claude/skills/docs-sync/SKILL.md', 1],
  ['.agents/skills/docs-sync/SKILL.md', 1],
  ['.claude/rules/migration-progress-sync.md', 2],
  ['.claude/rules/tdd-mandatory-cycle.md', 1],
];

// 同期の対象外。PR 全体の差分と未追跡ファイルを走査する別の検査で、staged diff を見る上の走査とは範囲が異なる。
const EXCLUDED = [
  '.claude/skills/html-to-nextjs-migration/SKILL.md',
  '.agents/skills/html-to-nextjs-migration/SKILL.md',
];

// このテスト自身が PII 検査に検出されないよう、保護された語は連結で組み立てる
const USERS = 'User' + 's';
const HOME = 'hom' + 'e';
const OPT = 'op' + 't';
const OTHER = 'ali' + 'ce';
const USERS_LOWER = 'user' + 's';
const ENCODED_USERS = '%55' + 'sers';
const ENCODED_HOME = '%68' + 'ome';
const ENCODED_HOME_MIXED = '%68' + '%6Fme';

const DETECTED = [
  `/${USERS}/${OTHER}/project`,
  `/${HOME}/${OTHER}/project`,
  `file:///${USERS}/${OTHER}/project`,
  `/${USERS}/JohnDoe/project`,
  `/${OPT}/johndoe/project`,
  // エンコードされた区切り文字
  `file:///${USERS}%2F${OTHER}/project`,
  `file:///${USERS}%2f${OTHER}/project`,
  `file:///Volumes/Ext%2F${USERS}%2F${OTHER}/project`,
  `file:///C:%5C${USERS}%5C${OTHER}%5Cproject`,
  // プレースホルダーより下にあるエンコードされた保護ディレクトリ
  `file:///${USERS}/johndoe/${ENCODED_USERS}/${OTHER}/project`,
  `file:///${USERS}/johndoe/${ENCODED_HOME}/${OTHER}/project`,
  `file:///${USERS}/johndoe/${ENCODED_HOME_MIXED}/${OTHER}/project`,
  `file:///${USERS}/johndoe/project%2F${USERS}%2F${OTHER}/project`,
  `/${USERS}/johndoe/${USERS}/${OTHER}/project`,
  // プレースホルダーを経由した親ディレクトリへの移動
  `/${USERS}/johndoe/../${OTHER}/project`,
  `/${USERS}/johndoe/%2e%2e/${OTHER}/project`,
  `file:///${USERS}%2Fjohndoe%2F..%2F${OTHER}/project`,
  `D:\\Data\\${USERS}\\johndoe\\..\\${OTHER}\\project`,
  // ネストした Users の検出
  `D:\\Data\\${USERS}\\${OTHER}\\project`,
  `D:\\Data\\${USERS}\\johndoe\\${USERS}\\${OTHER}\\project`,
  `D:\\${USERS}\\${OTHER}\\${USERS}\\johndoe\\project`,
  `/${OPT}/${OTHER}/${USERS}/johndoe/project`,
  // 空白を含む要素
  `C:\\Program Files\\${USERS}\\${OTHER}\\project`,
  // Windows の小文字表記
  `c:\\${USERS_LOWER}\\${OTHER}\\project`,
  // 区切り文字がスラッシュの Windows の file URL
  `file:///C:/${USERS}/${OTHER}/project`,
  // UNC パス
  `\\\\server\\${USERS}\\${OTHER}\\project`,
  `\\\\server\\share\\${USERS}\\${OTHER}\\project`,
];

const ALLOWED = [
  `/${USERS}/johndoe/project`,
  `/${HOME}/johndoe/project`,
  `C:\\${USERS}\\johndoe\\project`,
  `file:///${USERS}/johndoe/project`,
  `file:///${USERS}%2Fjohndoe/project`,
  `file:///C:%5C${USERS}%5Cjohndoe%5Cproject`,
  // ネストしたプレースホルダー
  `D:\\Data\\${USERS}\\johndoe\\project`,
  `/mnt/c/${USERS}/johndoe/project`,
  // URL のパス部分と相対パスは対象外
  `https://example.com/${USERS}/${OTHER}/project`,
  `https://example.com/a%2F${USERS}%2F${OTHER}/project`,
  `./relative/${USERS}/project`,
  // 空白を含む要素・UNC・file URL のプレースホルダー
  `C:\\Program Files\\${USERS}\\johndoe\\project`,
  `\\\\server\\${USERS}\\johndoe\\project`,
  `file:///C:/${USERS}/johndoe/project`,
  // POSIX の小文字表記は対象外。ガイドの API 例（ユーザー一覧のルート）を誤検出するため、大文字始まりだけを検出する
  `/${USERS_LOWER}/123/orders`,
];

function extractScans(source: string): string[] {
  const content = readFileSync(source, 'utf8');
  return [...content.matchAll(/^# >>> pii-scan\n([\s\S]*?)\n# <<< pii-scan$/gm)].map((match) => match[1] ?? '');
}

function utf16le(text: string, bom: boolean): Buffer {
  const body = Buffer.from(`${text}\n`, 'utf16le');
  return bom ? Buffer.concat([Buffer.from([0xff, 0xfe]), body]) : body;
}

function utf16be(text: string, bom: boolean): Buffer {
  return Buffer.from(utf16le(text, bom)).swap16();
}

const GIT_REPO_ENV_VARS = [
  'GIT_DIR',
  'GIT_WORK_TREE',
  'GIT_INDEX_FILE',
  'GIT_OBJECT_DIRECTORY',
  'GIT_ALTERNATE_OBJECT_DIRECTORIES',
  'GIT_COMMON_DIR',
  'GIT_PREFIX',
  'GIT_SUPER_PREFIX',
  'GIT_NAMESPACE',
  'GIT_IMPLICIT_WORK_TREE',
  'GIT_GRAFT_FILE',
  'GIT_SHALLOW_FILE',
  'GIT_CONFIG',
  'GIT_CONFIG_GLOBAL',
  'GIT_CONFIG_SYSTEM',
  'GIT_CONFIG_NOSYSTEM',
  'GIT_ATTR_NOSYSTEM',
  'GIT_ATTR_SOURCE',
  'GIT_CONFIG_PARAMETERS',
  'GIT_CONFIG_COUNT',
  'GIT_NO_REPLACE_OBJECTS',
  'GIT_REPLACE_REF_BASE',
  'GIT_TEMPLATE_DIR',
  'GIT_LITERAL_PATHSPECS',
  'GIT_AUTHOR_NAME',
  'GIT_AUTHOR_EMAIL',
  'GIT_AUTHOR_DATE',
  'GIT_COMMITTER_NAME',
  'GIT_COMMITTER_EMAIL',
  'GIT_COMMITTER_DATE',
] as const;

const INHERITED_SCAN_ENV_VARS = [
  'PII_SCAN_UTF16_ENDIAN',
  'PII_SCAN_UTF16_OUT',
] as const;

const EMPTY_GIT_CONFIG = process.platform === 'win32' ? 'NUL' : '/dev/null';

function isolatedGitEnv(overrides?: Partial<NodeJS.ProcessEnv>): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env };
  for (const key of GIT_REPO_ENV_VARS) {
    delete env[key];
  }
  for (const key of INHERITED_SCAN_ENV_VARS) {
    delete env[key];
  }
  for (const key of Object.keys(env)) {
    if (/^GIT_CONFIG_(KEY|VALUE)_\d+$/.test(key)) {
      delete env[key];
    }
  }
  env.GIT_CONFIG_GLOBAL = EMPTY_GIT_CONFIG;
  env.GIT_CONFIG_NOSYSTEM = '1';
  env.GIT_ATTR_NOSYSTEM = '1';
  env.GIT_CONFIG_COUNT = '1';
  env.GIT_CONFIG_KEY_0 = 'core.attributesFile';
  env.GIT_CONFIG_VALUE_0 = EMPTY_GIT_CONFIG;
  return overrides ? { ...env, ...overrides } : env;
}

describe(`PII 検査: ${CANONICAL}`, () => {
  const body = () => {
    const found = extractScans(CANONICAL)[0];
    if (found === undefined) throw new Error(`PII 検査が見つかりません: ${CANONICAL}`);
    return found;
  };
  let repository = '';
  let scriptPath = '';

  function scan(text: string | Buffer) {
    writeFileSync(join(repository, 'staged.txt'), typeof text === 'string' ? `${text}\n` : text);
    const added = spawnSync('git', ['add', 'staged.txt'], { cwd: repository, encoding: 'utf8', env: isolatedGitEnv() });
    if (added.status !== 0) throw new Error(added.stderr);
    return spawnSync('bash', [scriptPath], { cwd: repository, encoding: 'utf8', env: isolatedGitEnv() });
  }

  beforeAll(() => {
    repository = mkdtempSync(join(tmpdir(), 'pii-scan-'));
    scriptPath = join(repository, '.git-scan.sh');
    const initialized = spawnSync('git', ['init', '-q'], { cwd: repository, encoding: 'utf8', env: isolatedGitEnv() });
    if (initialized.status !== 0) throw new Error(initialized.stderr);
    writeFileSync(scriptPath, `${body()}\n`);
  });

  afterAll(() => {
    rmSync(repository, { recursive: true, force: true });
  });

  it('スクリプトに CR が含まれない', () => {
    expect(body()).not.toContain('\r');
  });

  it.each(DETECTED)('検出する: %s', (text) => {
    const result = scan(text);

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('PII detected');
  });

  it.each(ALLOWED)('許可する: %s', (text) => {
    const result = scan(text);

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('PII check passed');
  });

  it('検出時はデコード前のパスを表示する', () => {
    const text = `file:///${USERS}/johndoe/${ENCODED_USERS}/${OTHER}/project`;

    const result = scan(text);

    expect(result.stdout).toContain(ENCODED_USERS);
  });
  describe('UTF-16 で保存されたファイル', () => {
    const detected = `/${USERS}/${OTHER}/project`;
    const placeholder = `/${USERS}/johndoe/project`;

    it.each([
      ['BOM 付き UTF-16LE', utf16le(detected, true)],
      ['BOM 付き UTF-16BE', utf16be(detected, true)],
      ['BOM なし UTF-16LE', utf16le(detected, false)],
      ['BOM なし UTF-16BE', utf16be(detected, false)],
      ['非 ASCII のユーザー名', utf16le(`/${USERS}/\u7530\u4e2d/project`, true)],
      ['CR 区切りの次行', utf16le(`https://example.com\r${detected}`, true)],
      ['CRLF 区切りの次行', utf16le(`note\r\n${detected}\r\n`, true)],
      ['長い行の末尾', utf16le(`${'x'.repeat(200)} ${detected}`, true)],
    ])('検出する: %s', (_name, bytes) => {
      const result = scan(bytes);

      expect(result.status).toBe(1);
      expect(result.stderr).toContain('PII detected');
    });

    it('内容を隠す textconv が設定されていても検出する', () => {
      writeFileSync(join(repository, '.git', 'info', 'attributes'), 'staged.txt diff=hide\n');
      const configured = spawnSync('git', ['config', 'diff.hide.textconv', 'true'], { cwd: repository, encoding: 'utf8', env: isolatedGitEnv() });
      if (configured.status !== 0) throw new Error(configured.stderr);

      try {
        const result = scan(utf16le(detected, true));

        expect(result.status).toBe(1);
        expect(result.stderr).toContain('PII detected');
      } finally {
        rmSync(join(repository, '.git', 'info', 'attributes'), { force: true });
        spawnSync('git', ['config', '--unset', 'diff.hide.textconv'], { cwd: repository, env: isolatedGitEnv() });
      }
    });

    it.each([
      ['プレースホルダー', utf16le(placeholder, true)],
      ['CRLF 区切りのプレースホルダー', utf16le(`note\r\n${placeholder}\r\n`, true)],
      ['NUL と 0xFF を含むバイナリ', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00, 0xff, 0xfe, 0x00, 0x2f, 0xff, 0x00, 0x0a, 0x01])],
    ])('許可する: %s', (_name, bytes) => {
      const result = scan(bytes);

      expect(result.status).toBe(0);
      expect(result.stdout).toContain('PII check passed');
    });

    it('複数の UTF-16 ファイルでも後続 blob の PII を検出する', () => {
      writeFileSync(join(repository, 'staged.txt'), utf16le(placeholder, true));
      writeFileSync(join(repository, 'staged-second.txt'), utf16le(detected, true));
      const added = spawnSync('git', ['add', 'staged.txt', 'staged-second.txt'], { cwd: repository, encoding: 'utf8', env: isolatedGitEnv() });
      if (added.status !== 0) throw new Error(added.stderr);

      try {
        const result = spawnSync('bash', [scriptPath], { cwd: repository, encoding: 'utf8', env: isolatedGitEnv() });

        expect(result.status).toBe(1);
        expect(result.stderr).toContain('PII detected');
      } finally {
        spawnSync('git', ['rm', '-qf', 'staged-second.txt'], { cwd: repository, env: isolatedGitEnv() });
      }
    });

    it('既存の UTF-16 ファイルに未変更のパスがあっても無害な追記は許可し、新規 PII 追記・非 ASCII ユーザー名変更は検出する', () => {
      const repo = mkdtempSync(join(tmpdir(), 'pii-scan-utf16-diff-'));
      try {
        const git = (...args: string[]) => {
          const r = spawnSync('git', args, { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
          if (r.status !== 0) throw new Error(r.stderr);
          return r;
        };
        git('init', '-q');
        git('config', 'user.email', 'test@example.com');
        git('config', 'user.name', 'Test');

        const target = join(repo, 'utf16.txt');
        writeFileSync(target, utf16le(`existing ${detected}\n/${USERS}/\u7530\u4e2d/project`, true));
        git('add', 'utf16.txt');
        git('commit', '-qm', 'initial');

        // 既存パスは変更せず無害な行のみ追加 → 許可
        writeFileSync(target, utf16le(`existing ${detected}\n/${USERS}/\u7530\u4e2d/project\nsafe addition`, true));
        git('add', 'utf16.txt');
        const passResult = spawnSync('bash', [scriptPath], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
        expect(passResult.status).toBe(0);
        expect(passResult.stdout).toContain('PII check passed');

        // 同じ文字数の異なる非 ASCII ユーザー名へ変更 → 検出
        writeFileSync(target, utf16le(`existing ${detected}\n/${USERS}/\u4f50\u85e4/project`, true));
        git('add', 'utf16.txt');
        const renameResult = spawnSync('bash', [scriptPath], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
        expect(renameResult.status).toBe(1);
        expect(renameResult.stderr).toContain('PII detected');

        // 新しい PII パスを追加 → 検出
        writeFileSync(target, utf16le(`existing ${detected}\n/${USERS}/\u7530\u4e2d/project\nadded /${USERS}/bob/project`, true));
        git('add', 'utf16.txt');
        const failResult = spawnSync('bash', [scriptPath], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
        expect(failResult.status).toBe(1);
        expect(failResult.stderr).toContain('PII detected');
      } finally {
        rmSync(repo, { recursive: true, force: true });
      }
    });

    it('BOM なし UTF-16LE / UTF-16BE は NUL 位置に偏りがあっても両方のバイト順を走査して検出する', () => {
      const outPath = join(repository, 'decoded.out');
      try {
        for (const [bytes, expected] of [
          [utf16le(`${'\u3000'.repeat(40)}\n${detected}`, false), detected],
          [utf16be(`${'\u3000'.repeat(40)}\n${detected}`, false), detected],
        ] as const) {
          rmSync(outPath, { force: true });
          writeFileSync(join(repository, 'staged.txt'), bytes);
          const added = spawnSync('git', ['add', 'staged.txt'], { cwd: repository, encoding: 'utf8', env: isolatedGitEnv() });
          if (added.status !== 0) throw new Error(added.stderr);

          const result = spawnSync('bash', [scriptPath], {
            cwd: repository,
            encoding: 'utf8',
            env: isolatedGitEnv({ PII_SCAN_UTF16_OUT: outPath }),
          });
          expect(result.status).toBe(1);
          expect(result.stderr).toContain('PII detected');
          const lines = readFileSync(outPath, 'utf8').trim().split('\n');
          expect(lines).toContain(expected);
        }
      } finally {
        rmSync(outPath, { force: true });
      }
    });

    it('BOM なし UTF-16 ファイルは既定で両方のバイト順を走査し、パス指定の PII_SCAN_UTF16_ENDIAN のみ単一バイト順を許可する（BOM 付きは BOM を優先）', () => {
      // BOM なし UTF-16BE のバイト列は BE 解釈で PII になるが LE 解釈では非 ASCII 文字のみ
      writeFileSync(join(repository, 'staged.txt'), utf16be(detected, false));
      const addedBe = spawnSync('git', ['add', 'staged.txt'], { cwd: repository, encoding: 'utf8', env: isolatedGitEnv() });
      if (addedBe.status !== 0) throw new Error(addedBe.stderr);

      const defaultBoth = spawnSync('bash', [scriptPath], { cwd: repository, encoding: 'utf8', env: isolatedGitEnv() });
      expect(defaultBoth.status).toBe(1);
      expect(defaultBoth.stderr).toContain('PII detected');

      const explicitBoth = spawnSync('bash', [scriptPath], {
        cwd: repository,
        encoding: 'utf8',
        env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: 'both' }),
      });
      expect(explicitBoth.status).toBe(1);
      expect(explicitBoth.stderr).toContain('PII detected');

      // 親環境から引き継がれ得る単一グローバル値 le / be は走査を狭めないよう拒否する
      for (const bare of ['le', 'be', 'LE', 'BE']) {
        const bareRejected = spawnSync('bash', [scriptPath], {
          cwd: repository,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: bare }),
        });
        expect(bareRejected.status).toBe(1);
        expect(bareRejected.stderr).toContain('PII_SCAN_UTF16_ENDIAN');
      }

      const onlyLe = spawnSync('bash', [scriptPath], {
        cwd: repository,
        encoding: 'utf8',
        env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: 'staged.txt=le' }),
      });
      expect(onlyLe.status).toBe(0);
      expect(onlyLe.stdout).toContain('PII check passed');

      const onlyBe = spawnSync('bash', [scriptPath], {
        cwd: repository,
        encoding: 'utf8',
        env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: 'staged.txt=be' }),
      });
      expect(onlyBe.status).toBe(1);
      expect(onlyBe.stderr).toContain('PII detected');

      // BOM なし UTF-16LE のバイト列はパス指定 BE で誤検出を避けつつ、パス指定 LE では検出する
      writeFileSync(join(repository, 'staged.txt'), utf16le(detected, false));
      const addedLe = spawnSync('git', ['add', 'staged.txt'], { cwd: repository, encoding: 'utf8', env: isolatedGitEnv() });
      if (addedLe.status !== 0) throw new Error(addedLe.stderr);

      const skipOppositeLe = spawnSync('bash', [scriptPath], {
        cwd: repository,
        encoding: 'utf8',
        env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: 'staged.txt=be' }),
      });
      expect(skipOppositeLe.status).toBe(0);
      expect(skipOppositeLe.stdout).toContain('PII check passed');

      const detectLe = spawnSync('bash', [scriptPath], {
        cwd: repository,
        encoding: 'utf8',
        env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: 'staged.txt=le' }),
      });
      expect(detectLe.status).toBe(1);
      expect(detectLe.stderr).toContain('PII detected');

      // BOM 付きファイルでは PII_SCAN_UTF16_ENDIAN より BOM のバイト順を優先し、BOM 側のみ復号出力する
      writeFileSync(join(repository, 'staged.txt'), utf16be(detected, true));
      const addedBomBe = spawnSync('git', ['add', 'staged.txt'], { cwd: repository, encoding: 'utf8', env: isolatedGitEnv() });
      if (addedBomBe.status !== 0) throw new Error(addedBomBe.stderr);

      const bomOutPath = join(repository, 'bom-wins.out');
      rmSync(bomOutPath, { force: true });
      try {
        const bomWins = spawnSync('bash', [scriptPath], {
          cwd: repository,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: 'staged.txt=le', PII_SCAN_UTF16_OUT: bomOutPath }),
        });
        expect(bomWins.status).toBe(1);
        expect(bomWins.stderr).toContain('PII detected');
        expect(readFileSync(bomOutPath, 'utf8')).toBe(`${detected}\n`);
      } finally {
        rmSync(bomOutPath, { force: true });
      }

      // 不正な PII_SCAN_UTF16_ENDIAN 値は fail closed で拒否する
      const stagedHex = Buffer.from('staged.txt', 'utf8').toString('hex');
      for (const bad of [
        'invalid',
        'le',
        'be',
        '=le',
        'staged.txt=bad',
        'staged.txt=le\nstaged.txt=be',
        `staged.txt=le\nhex:${stagedHex}=be`,
        'le\nstaged.txt=be',
        'not-staged.txt=le',
        'hex:=le',
        'hex:abc=le',
        'hex:zz=le',
      ]) {
        const invalidEndian = spawnSync('bash', [scriptPath], {
          cwd: repository,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: bad }),
        });
        expect(invalidEndian.status).toBe(1);
        expect(invalidEndian.stderr).toContain('PII_SCAN_UTF16_ENDIAN');
      }

      // 複数 BOM なし UTF-16 ファイルが混在するとき、ファイル指定の上書きは対象ファイルだけに効き、グローバル単一指定は拒否する
      const detectedStaged = `/${USERS}/${OTHER}/from-staged`;
      const detectedStagedBe = `/${USERS}/bob/from-staged-be`;
      writeFileSync(join(repository, 'staged.txt'), utf16be(detectedStaged, false));
      writeFileSync(join(repository, 'staged-be.txt'), utf16be(detectedStagedBe, false));
      const addedMixed = spawnSync('git', ['add', 'staged.txt', 'staged-be.txt'], {
        cwd: repository,
        encoding: 'utf8',
        env: isolatedGitEnv(),
      });
      if (addedMixed.status !== 0) throw new Error(addedMixed.stderr);
      try {
        // グローバル le 指定は複数 BOM なしファイルで黙って BE を飛ばさず拒否する
        const globalMixed = spawnSync('bash', [scriptPath], {
          cwd: repository,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: 'le' }),
        });
        expect(globalMixed.status).toBe(1);
        expect(globalMixed.stderr).toContain('PII_SCAN_UTF16_ENDIAN');

        // staged.txt=le は staged.txt のみに適用され、未指定の staged-be.txt は both で BE の PII を検出する
        const scopedOne = spawnSync('bash', [scriptPath], {
          cwd: repository,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: 'staged.txt=le' }),
        });
        expect(scopedOne.status).toBe(1);
        expect(scopedOne.stderr).toContain('PII detected');
        expect(scopedOne.stdout).toContain(detectedStagedBe);
        expect(scopedOne.stdout).not.toContain(detectedStaged);

        // staged.txt=le と staged-be.txt=be を個別に指定すると、両方がそれぞれのバイト順で走査される
        writeFileSync(join(repository, 'staged-be.txt'), utf16le(detectedStagedBe, false));
        const addedSwap = spawnSync('git', ['add', 'staged-be.txt'], {
          cwd: repository,
          encoding: 'utf8',
          env: isolatedGitEnv(),
        });
        if (addedSwap.status !== 0) throw new Error(addedSwap.stderr);

        const scopedBoth = spawnSync('bash', [scriptPath], {
          cwd: repository,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: 'staged.txt=le\nstaged-be.txt=be' }),
        });
        expect(scopedBoth.status).toBe(0);
        expect(scopedBoth.stdout).toContain('PII check passed');

        // 片方だけ実エンコーディングと一致する複数ファイル指定でも UTF-16 走査が行われ、一致したファイルのパスだけを報告する
        const scopedMixed = spawnSync('bash', [scriptPath], {
          cwd: repository,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: 'staged.txt=le\nstaged-be.txt=le' }),
        });
        expect(scopedMixed.status).toBe(1);
        expect(scopedMixed.stderr).toContain('PII detected');
        expect(scopedMixed.stdout).toContain(detectedStagedBe);
        expect(scopedMixed.stdout).not.toContain(detectedStaged);
      } finally {
        spawnSync('git', ['rm', '-qf', 'staged-be.txt'], { cwd: repository, env: isolatedGitEnv() });
      }

      // 引用符を含むパスでも Git のパス引用に左右されずファイル指定のバイト順と完全一致する
      const quotedName = 'staged-"quoted".txt';
      writeFileSync(join(repository, 'staged.txt'), utf16le(placeholder, true));
      writeFileSync(join(repository, quotedName), utf16be(detected, false));
      const addedQuoted = spawnSync('git', ['add', 'staged.txt', quotedName], {
        cwd: repository,
        encoding: 'utf8',
        env: isolatedGitEnv(),
      });
      if (addedQuoted.status !== 0) throw new Error(addedQuoted.stderr);
      try {
        const quotedAsLe = spawnSync('bash', [scriptPath], {
          cwd: repository,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: `${quotedName}=le` }),
        });
        expect(quotedAsLe.status).toBe(0);
        expect(quotedAsLe.stdout).toContain('PII check passed');

        const quotedAsBe = spawnSync('bash', [scriptPath], {
          cwd: repository,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: `${quotedName}=be` }),
        });
        expect(quotedAsBe.status).toBe(1);
        expect(quotedAsBe.stderr).toContain('PII detected');
      } finally {
        spawnSync('git', ['rm', '-qf', quotedName], { cwd: repository, env: isolatedGitEnv() });
      }

      // PNG 等の非 UTF-16 バイナリは未指定のまま両バイト順で走査され、単一グローバル指定は拒否する
      const pngBlob = Buffer.from([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
        0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
        0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
        0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
      ]);
      writeFileSync(join(repository, 'staged.txt'), utf16be(detected, false));
      writeFileSync(join(repository, 'image.png'), pngBlob);
      const addedWithPng = spawnSync('git', ['add', 'staged.txt', 'image.png'], {
        cwd: repository,
        encoding: 'utf8',
        env: isolatedGitEnv(),
      });
      if (addedWithPng.status !== 0) throw new Error(addedWithPng.stderr);
      try {
        const globalWithPng = spawnSync('bash', [scriptPath], {
          cwd: repository,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: 'le' }),
        });
        expect(globalWithPng.status).toBe(1);
        expect(globalWithPng.stderr).toContain('PII_SCAN_UTF16_ENDIAN');

        const leWithPng = spawnSync('bash', [scriptPath], {
          cwd: repository,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: 'staged.txt=le' }),
        });
        expect(leWithPng.status).toBe(0);
        expect(leWithPng.stdout).toContain('PII check passed');

        // PNG ヘッダに UTF-16BE の PII を埋め込んだポリグロットは他ファイルのパス指定時でも両バイト順走査で検出する
        writeFileSync(join(repository, 'image.png'), Buffer.concat([pngBlob, utf16be(detected, false)]));
        const addedPolyglot = spawnSync('git', ['add', 'image.png'], {
          cwd: repository,
          encoding: 'utf8',
          env: isolatedGitEnv(),
        });
        if (addedPolyglot.status !== 0) throw new Error(addedPolyglot.stderr);

        const polyglotResult = spawnSync('bash', [scriptPath], {
          cwd: repository,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: 'staged.txt=le' }),
        });
        expect(polyglotResult.status).toBe(1);
        expect(polyglotResult.stderr).toContain('PII detected');
      } finally {
        spawnSync('git', ['rm', '-qf', 'image.png'], { cwd: repository, env: isolatedGitEnv() });
      }

      // 無圧縮 BMP 画像も未指定のまま両バイト順で走査され、単一グローバル指定は拒否する
      const bmpHeader = Buffer.from([
        0x42, 0x4d, // "BM"
        0xe6, 0x04, 0x00, 0x00, // bfSize = 1254 (54 + 1200)
        0x00, 0x00, 0x00, 0x00, // bfReserved1, bfReserved2
        0x36, 0x00, 0x00, 0x00, // bfOffBits = 54
        0x28, 0x00, 0x00, 0x00, // biSize = 40 (BITMAPINFOHEADER)
        0x14, 0x00, 0x00, 0x00, // biWidth = 20
        0x14, 0x00, 0x00, 0x00, // biHeight = 20
        0x01, 0x00, // biPlanes = 1
        0x18, 0x00, // biBitCount = 24
        0x00, 0x00, 0x00, 0x00, // biCompression = BI_RGB
        0xb0, 0x04, 0x00, 0x00, // biSizeImage = 1200
        0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
        0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
      ]);
      const bmpBlob = Buffer.concat([bmpHeader, Buffer.alloc(1200, 0x30)]);
      writeFileSync(join(repository, 'staged.txt'), utf16be(detected, false));
      writeFileSync(join(repository, 'image.bmp'), bmpBlob);
      const addedWithBmp = spawnSync('git', ['add', 'staged.txt', 'image.bmp'], {
        cwd: repository,
        encoding: 'utf8',
        env: isolatedGitEnv(),
      });
      if (addedWithBmp.status !== 0) throw new Error(addedWithBmp.stderr);
      try {
        const globalWithBmp = spawnSync('bash', [scriptPath], {
          cwd: repository,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: 'le' }),
        });
        expect(globalWithBmp.status).toBe(1);
        expect(globalWithBmp.stderr).toContain('PII_SCAN_UTF16_ENDIAN');

        const leWithBmp = spawnSync('bash', [scriptPath], {
          cwd: repository,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: 'staged.txt=le' }),
        });
        expect(leWithBmp.status).toBe(0);
        expect(leWithBmp.stdout).toContain('PII check passed');

        writeFileSync(join(repository, 'image.bmp'), Buffer.concat([bmpBlob, utf16be(detected, false)]));
        const addedBmpPolyglot = spawnSync('git', ['add', 'image.bmp'], {
          cwd: repository,
          encoding: 'utf8',
          env: isolatedGitEnv(),
        });
        if (addedBmpPolyglot.status !== 0) throw new Error(addedBmpPolyglot.stderr);

        const bmpPolyglotResult = spawnSync('bash', [scriptPath], {
          cwd: repository,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: 'staged.txt=le' }),
        });
        expect(bmpPolyglotResult.status).toBe(1);
        expect(bmpPolyglotResult.stderr).toContain('PII detected');
      } finally {
        spawnSync('git', ['rm', '-qf', 'image.bmp'], { cwd: repository, env: isolatedGitEnv() });
      }

      // 改行を含むパスで別ファイルの上書きを捏造できない（曖昧な生指定は拒否し、hex: 指定のみ対象ファイルに適用する）
      const nlRepo = mkdtempSync(join(tmpdir(), 'pii-scan-nl-path-'));
      try {
        const git = (...args: string[]) => {
          const r = spawnSync('git', args, { cwd: nlRepo, encoding: 'utf8', env: isolatedGitEnv() });
          if (r.status !== 0) throw new Error(r.stderr);
          return r;
        };
        git('init', '-q');
        const nlName = 'a=le\nsecret.txt';
        const nlHex = Buffer.from(nlName, 'utf8').toString('hex');
        const secretHex = Buffer.from('secret.txt', 'utf8').toString('hex');
        const detectedNl = `/${USERS}/${OTHER}/from-nl`;
        const detectedSecret = `/${USERS}/bob/from-secret`;
        writeFileSync(join(nlRepo, nlName), utf16be(detectedNl, false));
        writeFileSync(join(nlRepo, 'secret.txt'), utf16be(detectedSecret, false));
        git('add', nlName, 'secret.txt');

        // 未ステージの "a" を生む生指定は拒否され secret.txt の走査を無効化できない
        const ambiguousNoA = spawnSync('bash', [scriptPath], {
          cwd: nlRepo,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: `${nlName}=le` }),
        });
        expect(ambiguousNoA.status).toBe(1);
        expect(ambiguousNoA.stderr).toContain('PII_SCAN_UTF16_ENDIAN');

        // "a" 自体がステージ済みでも改行パス混在下の生テキスト複数行指定は拒否する
        writeFileSync(join(nlRepo, 'a'), 'safe\n');
        git('add', 'a');
        const ambiguousWithA = spawnSync('bash', [scriptPath], {
          cwd: nlRepo,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: `${nlName}=le` }),
        });
        expect(ambiguousWithA.status).toBe(1);
        expect(ambiguousWithA.stderr).toContain('PII_SCAN_UTF16_ENDIAN');

        // hex: 指定は対象ファイル（a=le\nsecret.txt）だけに効き、secret.txt の BE PII だけを検出する
        const hexScopedOnlyNl = spawnSync('bash', [scriptPath], {
          cwd: nlRepo,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: `hex:${nlHex}=le` }),
        });
        expect(hexScopedOnlyNl.status).toBe(1);
        expect(hexScopedOnlyNl.stderr).toContain('PII detected');
        expect(hexScopedOnlyNl.stdout).toContain(detectedSecret);
        expect(hexScopedOnlyNl.stdout).not.toContain(detectedNl);

        // hex: で両ファイルを明示指定した場合のみ両方に適用される
        const hexScopedBoth = spawnSync('bash', [scriptPath], {
          cwd: nlRepo,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: `hex:${nlHex}=le\nhex:${secretHex}=le` }),
        });
        expect(hexScopedBoth.status).toBe(0);
        expect(hexScopedBoth.stdout).toContain('PII check passed');

        // hex: の複数ファイル指定でも片方だけ実エンコーディングと一致する場合は一致したファイルのパスだけを報告する
        const hexScopedMixed = spawnSync('bash', [scriptPath], {
          cwd: nlRepo,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: `hex:${nlHex}=le\nhex:${secretHex}=be` }),
        });
        expect(hexScopedMixed.status).toBe(1);
        expect(hexScopedMixed.stderr).toContain('PII detected');
        expect(hexScopedMixed.stdout).toContain(detectedSecret);
        expect(hexScopedMixed.stdout).not.toContain(detectedNl);

        // 対照: 同じ LE/BE 指定で secret.txt を LE でステージすると、明示的な BE 指定により LE パスは抑制される（指定が無視され both に落ちると検出され失敗する）
        writeFileSync(join(nlRepo, 'secret.txt'), utf16le(detectedSecret, false));
        git('add', 'secret.txt');
        const hexScopedMixedControl = spawnSync('bash', [scriptPath], {
          cwd: nlRepo,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: `hex:${nlHex}=le\nhex:${secretHex}=be` }),
        });
        expect(hexScopedMixedControl.status).toBe(0);
        expect(hexScopedMixedControl.stdout).toContain('PII check passed');
        expect(hexScopedMixedControl.stdout).not.toContain(detectedSecret);
        expect(hexScopedMixedControl.stdout).not.toContain(detectedNl);
      } finally {
        rmSync(nlRepo, { recursive: true, force: true });
      }

      // リテラルな hex:... パスと別ファイルの 16 進復号形が衝突する曖昧な生の hex: 指定は拒否し、./hex:... でのみリテラル側を選択する
      const hexAmbigRepo = mkdtempSync(join(tmpdir(), 'pii-scan-hex-ambig-'));
      try {
        const git = (...args: string[]) => {
          const r = spawnSync('git', args, { cwd: hexAmbigRepo, encoding: 'utf8', env: isolatedGitEnv() });
          if (r.status !== 0) throw new Error(r.stderr);
          return r;
        };
        git('init', '-q');
        const targetHex = Buffer.from('ab', 'utf8').toString('hex'); // 6162
        const literalHexName = `hex:${targetHex}`;
        const literalHexEncoded = Buffer.from(literalHexName, 'utf8').toString('hex');
        const detectedAb = `/${USERS}/${OTHER}/from-ab`;
        const detectedLiteralHex = `/${USERS}/bob/from-literal-hex`;
        writeFileSync(join(hexAmbigRepo, 'ab'), utf16be(detectedAb, false));
        writeFileSync(join(hexAmbigRepo, literalHexName), utf16be(detectedLiteralHex, false));
        git('add', 'ab', literalHexName);

        // 生の hex:6162=le はリテラル hex:6162 と ab の 16 進復号形の両方に一致し曖昧なため拒否する
        const ambiguousRawHex = spawnSync('bash', [scriptPath], {
          cwd: hexAmbigRepo,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: `${literalHexName}=le` }),
        });
        expect(ambiguousRawHex.status).toBe(1);
        expect(ambiguousRawHex.stderr).toContain('PII_SCAN_UTF16_ENDIAN');

        // ./hex:6162=le はリテラルな hex:6162 のみに適用され、ab の BE PII は検出する
        const explicitLiteralHex = spawnSync('bash', [scriptPath], {
          cwd: hexAmbigRepo,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: `./${literalHexName}=le` }),
        });
        expect(explicitLiteralHex.status).toBe(1);
        expect(explicitLiteralHex.stderr).toContain('PII detected');
        expect(explicitLiteralHex.stdout).toContain(detectedAb);
        expect(explicitLiteralHex.stdout).not.toContain(detectedLiteralHex);

        // 逆に ab=le（および曖昧でない hex:2e2f6162=le）は ab のみに適用され、hex:6162 の BE PII を検出する
        for (const spec of ['ab=le', `hex:2e2f${targetHex}=le`]) {
          const onlyAb = spawnSync('bash', [scriptPath], {
            cwd: hexAmbigRepo,
            encoding: 'utf8',
            env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: spec }),
          });
          expect(onlyAb.status).toBe(1);
          expect(onlyAb.stderr).toContain('PII detected');
          expect(onlyAb.stdout).toContain(detectedLiteralHex);
          expect(onlyAb.stdout).not.toContain(detectedAb);
        }

        // hex:<hex(hex:6162)>=le も衝突なくリテラルな hex:6162 を選択できる
        const hexEncodedLiteral = spawnSync('bash', [scriptPath], {
          cwd: hexAmbigRepo,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: `hex:${literalHexEncoded}=le` }),
        });
        expect(hexEncodedLiteral.status).toBe(1);
        expect(hexEncodedLiteral.stderr).toContain('PII detected');
        expect(hexEncodedLiteral.stdout).toContain(detectedAb);
        expect(hexEncodedLiteral.stdout).not.toContain(detectedLiteralHex);

        // 両方を明示指定すれば両方とも LE で走査されて通過する
        const bothExplicit = spawnSync('bash', [scriptPath], {
          cwd: hexAmbigRepo,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: `./${literalHexName}=le\nab=le` }),
        });
        expect(bothExplicit.status).toBe(0);
        expect(bothExplicit.stdout).toContain('PII check passed');

        // リテラルな hex:6162 のみを残した場合も生の hex:6162=le は拒否し、./hex:6162=le を要求する
        git('rm', '-qf', 'ab');
        const onlyLiteralRaw = spawnSync('bash', [scriptPath], {
          cwd: hexAmbigRepo,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: `${literalHexName}=le` }),
        });
        expect(onlyLiteralRaw.status).toBe(1);
        expect(onlyLiteralRaw.stderr).toContain('PII_SCAN_UTF16_ENDIAN');

        const onlyLiteralExplicit = spawnSync('bash', [scriptPath], {
          cwd: hexAmbigRepo,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: `./${literalHexName}=le` }),
        });
        expect(onlyLiteralExplicit.status).toBe(0);
        expect(onlyLiteralExplicit.stdout).toContain('PII check passed');
      } finally {
        rmSync(hexAmbigRepo, { recursive: true, force: true });
      }
    }, 30000);

    it('NUL の多い BOM なしファイルは単一グローバル指定で走査を狭められず、明示パス指定でのみ上書きできる', () => {
      const nulHeavySafe = Buffer.concat([Buffer.alloc(100, 0x00), utf16le('safe', false)]);
      const nulHeavyBePii = Buffer.concat([Buffer.alloc(100, 0x00), utf16be(detected, false)]);

      // NUL の多い BOM なしファイルが先・後どちらの順でも単一グローバル指定は拒否する
      for (const extraName of ['a-nul-heavy.txt', 'z-nul-heavy.txt']) {
        writeFileSync(join(repository, 'staged.txt'), utf16be(detected, false));
        writeFileSync(join(repository, extraName), nulHeavySafe);
        const added = spawnSync('git', ['add', 'staged.txt', extraName], {
          cwd: repository,
          encoding: 'utf8',
          env: isolatedGitEnv(),
        });
        if (added.status !== 0) throw new Error(added.stderr);
        try {
          const globalSingle = spawnSync('bash', [scriptPath], {
            cwd: repository,
            encoding: 'utf8',
            env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: 'le' }),
          });
          expect(globalSingle.status).toBe(1);
          expect(globalSingle.stderr).toContain('PII_SCAN_UTF16_ENDIAN');
        } finally {
          spawnSync('git', ['rm', '-qf', extraName], { cwd: repository, env: isolatedGitEnv() });
        }
      }

      // 単体の NUL 多過 BOM なしファイルも既定は両バイト順で検出し、単一グローバル指定は拒否、明示パス指定でのみ上書きできる
      writeFileSync(join(repository, 'staged.txt'), nulHeavyBePii);
      const addedSingle = spawnSync('git', ['add', 'staged.txt'], {
        cwd: repository,
        encoding: 'utf8',
        env: isolatedGitEnv(),
      });
      if (addedSingle.status !== 0) throw new Error(addedSingle.stderr);

      const defaultSingle = spawnSync('bash', [scriptPath], {
        cwd: repository,
        encoding: 'utf8',
        env: isolatedGitEnv(),
      });
      expect(defaultSingle.status).toBe(1);
      expect(defaultSingle.stderr).toContain('PII detected');

      const globalSingle = spawnSync('bash', [scriptPath], {
        cwd: repository,
        encoding: 'utf8',
        env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: 'le' }),
      });
      expect(globalSingle.status).toBe(1);
      expect(globalSingle.stderr).toContain('PII_SCAN_UTF16_ENDIAN');

      const scopedSingle = spawnSync('bash', [scriptPath], {
        cwd: repository,
        encoding: 'utf8',
        env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: 'staged.txt=le' }),
      });
      expect(scopedSingle.status).toBe(0);
      expect(scopedSingle.stdout).toContain('PII check passed');
    });

    it('UTF-16 出力ストリーム le_out / be_out を明示的に close し、未オープン時を許容しつつクローズ失敗で走査を中止する', () => {
      const scanBody = body();
      expect(scanBody).toContain('close(le_out) != 0');
      expect(scanBody).toContain('close(be_out) != 0');

      // 1 バイトの NUL のみで le_out / be_out が開かれない場合も誤失敗せず通過する
      const singleNul = scan(Buffer.from([0x00]));
      expect(singleNul.status).toBe(0);
      expect(singleNul.stdout).toContain('PII check passed');

      // le_out / be_out を正常に開いた後の書き出し・クローズ失敗（RLIMIT_FSIZE=0 による EFBIG）で非 0 終了することを確認する
      // （mawk / gawk ではバッファリングされた書き出しが END の close() で失敗し、BSD awk では flush 時の write error で失敗する）
      const decodeMatch = scanBody.match(/decode_utf16='([\s\S]*?)'\nwhile IFS=/);
      expect(decodeMatch?.[1]).toBeDefined();
      const decodeScript = decodeMatch?.[1] ?? '';
      const scratchDir = mkdtempSync(join(tmpdir(), 'pii-scan-close-'));
      try {
        const baseline = spawnSync(
          'bash',
          ['-c', 'trap "" XFSZ; ulimit -S -f 0; exec awk "$1"', '_', decodeScript],
          {
            input: '61 00 0a 00\n',
            encoding: 'utf8',
            env: {
              ...isolatedGitEnv(),
              PII_LE_OUT: '/dev/null',
              PII_BE_OUT: '/dev//null',
              PII_UTF16_ENDIAN: 'both',
            },
          },
        );
        expect(baseline.error).toBeUndefined();
        expect(baseline.signal).toBeNull();
        expect(baseline.status).toBe(0);
        expect(baseline.stdout.trim()).toBe('');

        const leFail = join(scratchDir, 'le.out');
        const beFail = join(scratchDir, 'be.out');
        for (const [lePath, bePath, openedTarget] of [
          [leFail, '/dev/null', leFail],
          ['/dev/null', beFail, beFail],
        ] as const) {
          const failed = spawnSync(
            'bash',
            ['-c', 'trap "" XFSZ; ulimit -S -f 0; exec awk "$1"', '_', decodeScript],
            {
              input: '61 00 0a 00\n',
              encoding: 'utf8',
              env: {
                ...isolatedGitEnv(),
                PII_LE_OUT: lePath,
                PII_BE_OUT: bePath,
                PII_UTF16_ENDIAN: 'both',
              },
            },
          );
          expect(existsSync(openedTarget)).toBe(true);
          expect(failed.error).toBeUndefined();
          expect(failed.signal).toBeNull();
          expect(typeof failed.status).toBe('number');
          expect(failed.status).not.toBe(0);
        }
      } finally {
        rmSync(scratchDir, { recursive: true, force: true });
      }
    });

    it('スキャナー実行中にステージ済み・変更前 UTF-16 blob の復号が失敗した場合に非 0 終了しエラーメッセージを出力する', () => {
      const realAwk = spawnSync('sh', ['-c', 'command -v awk'], {
        encoding: 'utf8',
        env: isolatedGitEnv(),
      }).stdout.trim();
      expect(realAwk.length).toBeGreaterThan(0);

      const failWorkDir = mkdtempSync(join(tmpdir(), 'pii-scan-decode-fail-'));
      const binDir = join(failWorkDir, 'bin');
      const failRepo = join(failWorkDir, 'repo');
      const counterPath = join(failWorkDir, 'awk.count');
      const logPath = join(failWorkDir, 'awk.log');
      try {
        mkdirSync(binDir, { recursive: true });
        mkdirSync(failRepo, { recursive: true });

        const awkShim = join(binDir, 'awk');
        writeFileSync(
          awkShim,
          [
            '#!/bin/sh',
            'if [ -n "${PII_LE_OUT:-}" ] && [ -n "${PII_TEST_AWK_COUNTER:-}" ]; then',
            '  n=0',
            '  if [ -f "$PII_TEST_AWK_COUNTER" ]; then',
            '    n=$(cat "$PII_TEST_AWK_COUNTER")',
            '  fi',
            '  n=$((n + 1))',
            '  printf \'%s\\n\' "$n" > "$PII_TEST_AWK_COUNTER"',
            '  if [ "$n" = "${PII_TEST_AWK_FAIL_ON:-}" ]; then',
            '    (trap "" XFSZ; ulimit -S -f 0; exec "$PII_TEST_REAL_AWK" "$@")',
            '    rc=$?',
            '    printf \'%s:%s\\n\' "$n" "$rc" >> "$PII_TEST_AWK_LOG"',
            '    exit "$rc"',
            '  fi',
            '  "$PII_TEST_REAL_AWK" "$@"',
            '  rc=$?',
            '  printf \'%s:%s\\n\' "$n" "$rc" >> "$PII_TEST_AWK_LOG"',
            '  exit "$rc"',
            'fi',
            'exec "$PII_TEST_REAL_AWK" "$@"',
            '',
          ].join('\n'),
        );
        chmodSync(awkShim, 0o755);

        const baseEnv = isolatedGitEnv();
        const runGit = (args: string[]) => {
          const r = spawnSync('git', args, { cwd: failRepo, encoding: 'utf8', env: baseEnv });
          if (r.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${r.stderr}`);
        };
        runGit(['init', '-q']);
        runGit(['config', 'user.email', 'test@example.com']);
        runGit(['config', 'user.name', 'Test User']);

        const runWithFailureOn = (failOnCall: string) => {
          rmSync(counterPath, { force: true });
          rmSync(logPath, { force: true });
          return spawnSync('bash', [scriptPath], {
            cwd: failRepo,
            encoding: 'utf8',
            env: {
              ...baseEnv,
              PATH: `${binDir}:${baseEnv.PATH ?? ''}`,
              PII_TEST_REAL_AWK: realAwk,
              PII_TEST_AWK_COUNTER: counterPath,
              PII_TEST_AWK_LOG: logPath,
              PII_TEST_AWK_FAIL_ON: failOnCall,
            },
          });
        };

        // 1. ステージ済み blob の復号失敗経路
        writeFileSync(join(failRepo, 'utf16.txt'), utf16le('safe staged', true));
        runGit(['add', 'utf16.txt']);

        const stagedFailed = runWithFailureOn('1');
        expect(stagedFailed.error).toBeUndefined();
        expect(stagedFailed.signal).toBeNull();
        expect(stagedFailed.status).not.toBe(0);
        expect(stagedFailed.stderr).toContain('UTF-16 decoding failed');
        const stagedLog = readFileSync(logPath, 'utf8').trim().split('\n');
        expect(stagedLog).toHaveLength(1);
        expect(stagedLog[0]).toMatch(/^1:[1-9]\d*$/);

        // 2. ステージ済み blob は正常に復号された後、変更前 blob の復号で失敗する経路
        runGit(['commit', '-q', '-m', 'initial utf16']);
        writeFileSync(join(failRepo, 'utf16.txt'), utf16le('safe updated', true));
        runGit(['add', 'utf16.txt']);

        const prevFailed = runWithFailureOn('2');
        expect(prevFailed.error).toBeUndefined();
        expect(prevFailed.signal).toBeNull();
        expect(prevFailed.status).not.toBe(0);
        expect(prevFailed.stderr).toContain('UTF-16 decoding failed');
        const prevLog = readFileSync(logPath, 'utf8').trim().split('\n');
        expect(prevLog).toHaveLength(2);
        expect(prevLog[0]).toBe('1:0');
        expect(prevLog[1]).toMatch(/^2:[1-9]\d*$/);
      } finally {
        rmSync(failWorkDir, { recursive: true, force: true });
      }
    });

    it('UTF-16 サロゲートペアを正しい UTF-8 に結合して PII_SCAN_UTF16_OUT へ出力し検出する', () => {
      const outPath = join(repository, 'surrogate.out');
      const supplementaryPath = `/${USERS}/\u{20BB7}\u91ce/\u{1F600}/project`;
      const expectedUtf8 = Buffer.from(supplementaryPath, 'utf8');
      try {
        for (const bytes of [
          utf16le(supplementaryPath, true),
          utf16be(supplementaryPath, true),
          utf16le(supplementaryPath, false),
          utf16be(supplementaryPath, false),
        ]) {
          rmSync(outPath, { force: true });
          writeFileSync(join(repository, 'staged.txt'), bytes);
          const added = spawnSync('git', ['add', 'staged.txt'], { cwd: repository, encoding: 'utf8', env: isolatedGitEnv() });
          if (added.status !== 0) throw new Error(added.stderr);

          const result = spawnSync('bash', [scriptPath], {
            cwd: repository,
            encoding: 'utf8',
            env: isolatedGitEnv({ PII_SCAN_UTF16_OUT: outPath }),
          });
          expect(result.status).toBe(1);
          expect(result.stderr).toContain('PII detected');
          const raw = readFileSync(outPath);
          expect(raw.includes(expectedUtf8)).toBe(true);
          expect(raw.toString('utf8').split('\n')).toContain(supplementaryPath);
        }

        // 孤立上位サロゲートや孤立下位サロゲートは有効な UTF-8 置換文字 U+FFFD として出力し、直後の有効なサロゲートペアも保持する
        rmSync(outPath, { force: true });
        const unpairedThenValid = Buffer.concat([
          Buffer.from([0xff, 0xfe]),
          Buffer.from([0x00, 0xd8]), // 孤立上位サロゲート U+D800（直後に有効ペアの上位サロゲート）
          Buffer.from(`\u{1F600}\n${supplementaryPath}\n`, 'utf16le'),
          Buffer.from([0x02, 0xd8]), // 孤立上位サロゲート U+D802（直後に通常文字）
          Buffer.from('a\n', 'utf16le'),
          Buffer.from([0x00, 0xdc]), // 孤立下位サロゲート U+DC00
          Buffer.from('b\n', 'utf16le'),
          Buffer.from([0x01, 0xd8]), // 末尾の孤立上位サロゲート U+D801
        ]);
        writeFileSync(join(repository, 'staged.txt'), unpairedThenValid);
        const added = spawnSync('git', ['add', 'staged.txt'], { cwd: repository, encoding: 'utf8', env: isolatedGitEnv() });
        if (added.status !== 0) throw new Error(added.stderr);

        const result = spawnSync('bash', [scriptPath], {
          cwd: repository,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_OUT: outPath }),
        });
        expect(result.status).toBe(1);
        expect(result.stderr).toContain('PII detected');
        const unpairedOut = readFileSync(outPath);
        const decodedText = new TextDecoder('utf-8', { fatal: true }).decode(unpairedOut);
        const decodedLines = decodedText.split('\n');
        expect(decodedLines).toContain('\uFFFD\u{1F600}');
        expect(decodedLines).toContain(supplementaryPath);
        expect(decodedLines).toContain('\uFFFDa');
        expect(decodedLines).toContain('\uFFFDb');
        expect(decodedLines).toContain('\uFFFD');
        expect(unpairedOut.includes(expectedUtf8)).toBe(true);
      } finally {
        rmSync(outPath, { force: true });
      }
    });

    it('U+0080 未満の制御文字を 1 バイト UTF-8 で出力し、NUL を安全に処理しつつ U+0080..U+07FF の 2 バイト符号化を維持する', () => {
      const outPath = join(repository, 'ascii-ctrl.out');
      const ctrlLine = 'a\u0001\u000b\u000c\u001b\u001f\u007fb';
      const nulPrefixedPath = `prefix\u0000${detected}`;
      const twoByteLine = '\u0080\u00e9\u07ff';
      try {
        writeFileSync(join(repository, 'staged.txt'), utf16le(`${ctrlLine}\n${nulPrefixedPath}\n${twoByteLine}`, true));
        const added = spawnSync('git', ['add', 'staged.txt'], { cwd: repository, encoding: 'utf8', env: isolatedGitEnv() });
        if (added.status !== 0) throw new Error(added.stderr);

        const result = spawnSync('bash', [scriptPath], {
          cwd: repository,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_OUT: outPath }),
        });
        expect(result.status).toBe(1);
        expect(result.stderr).toContain('PII detected');

        const raw = readFileSync(outPath);
        const decodedText = new TextDecoder('utf-8', { fatal: true }).decode(raw);
        const decodedLines = decodedText.split('\n');
        expect(decodedLines).toContain(ctrlLine);
        expect(decodedLines).toContain(`prefix ${detected}`);
        expect(decodedLines).toContain(twoByteLine);
        expect(raw.includes(Buffer.from([0xc2, 0x80, 0xc3, 0xa9, 0xdf, 0xbf]))).toBe(true);
        expect(raw.includes(0x00)).toBe(false);
      } finally {
        rmSync(outPath, { force: true });
      }
    });

    it('垂直タブ（VT）やフォームフィード（FF）を含むパスを走査入力で正規化して検出しつつ PII_SCAN_UTF16_OUT は保持する', () => {
      const outPath = join(repository, 'vt-ff.out');
      const vtBypass = `/${USERS}/johndoe\u000b/../${OTHER}/project`;
      const ffBypass = `/${USERS}/johndoe\u000c/project`;
      const vtInnerUsername = `/${USERS}/john\u000bdoe/project`;
      const ffInnerUsername = `/${USERS}/john\u000cdoe/project`;
      const vtSeparateOpt = `/${USERS}/johndoe/project\u000b/${OPT}/${OTHER}`;
      const ffSeparateOpt = `/${USERS}/johndoe/project\u000c/${OPT}/${OTHER}`;
      const vtAfterPlaceholder = `/${USERS}/johndoe\u000b`;
      const ffAfterPlaceholder = `/${USERS}/johndoe\u000c`;
      const vtAfterPlaceholderText = `/${USERS}/johndoe\u000bnext line`;
      const ffAfterWinPlaceholder = `C:\\${USERS}\\johndoe\u000c`;
      const vtAfterPlaceholderMid = `/${USERS}/johndoe\u000bbar/project`;
      const vtMultiUsername = `/${USERS}/johndoe\u000bfoo\u000bbar/project`;
      const vtFfMultiUsername = `/${USERS}/johndoe\u000bfoo\u000cbar/project`;
      const vtDotDotSubdir = `/${USERS}/johndoe/a\u000b/../${OTHER}/project`;
      const vtDotDotBeforeSep = `/${USERS}/johndoe/..\u000b/project`;
      const ffDotDotBeforeSep = `/${USERS}/johndoe/..\u000c/project`;
      const vtEncodedDotDotBeforeSep = `/${USERS}/johndoe/%2e%2e\u000b/project`;
      const vtWinDotDotBeforeSep = `C:\\${USERS}\\johndoe\\..\u000b\\project`;
      const vtTruncatedPlaceholder = `/${USERS}/johndoe\u000b/project`;
      const vtNestedUsers = `/${USERS}/johndoe/sub\u000bbar/${USERS}/${OTHER}/project`;
      try {
        // プレースホルダー直後の VT/FF（パス外）はユーザー名に取り込まず許可する（UTF-8・UTF-16 双方）
        for (const allowedPayload of [vtAfterPlaceholder, ffAfterPlaceholder, vtAfterPlaceholderText, ffAfterWinPlaceholder]) {
          const utf8Allowed = scan(allowedPayload);
          expect(utf8Allowed.status).toBe(0);
          expect(utf8Allowed.stdout).toContain('PII check passed');

          const utf16Allowed = scan(utf16le(allowedPayload, true));
          expect(utf16Allowed.status).toBe(0);
          expect(utf16Allowed.stdout).toContain('PII check passed');
        }

        // UTF-8 差分（パス内の VT/FF で偽プレースホルダー一致せず、VT/FF 区切り後の /${OPT}/${OTHER} も別パスとして検出する）
        for (const payload of [
          vtBypass,
          ffBypass,
          vtInnerUsername,
          ffInnerUsername,
          vtAfterPlaceholderMid,
          vtMultiUsername,
          vtFfMultiUsername,
          vtDotDotSubdir,
          vtDotDotBeforeSep,
          ffDotDotBeforeSep,
          vtEncodedDotDotBeforeSep,
          vtWinDotDotBeforeSep,
          vtTruncatedPlaceholder,
          vtNestedUsers,
          vtSeparateOpt,
          ffSeparateOpt,
        ]) {
          const result = scan(payload);
          expect(result.status).toBe(1);
          expect(result.stderr).toContain('PII detected');
        }
        expect(scan(vtDotDotBeforeSep).stdout.trim()).toBe(`/${USERS}/johndoe/..`);
        expect(scan(ffDotDotBeforeSep).stdout.trim()).toBe(`/${USERS}/johndoe/..`);
        expect(scan(vtEncodedDotDotBeforeSep).stdout.trim()).toBe(`/${USERS}/johndoe/%2e%2e`);
        expect(scan(vtWinDotDotBeforeSep).stdout.trim()).toBe(`C:\\${USERS}\\johndoe\\..`);
        expect(scan(vtTruncatedPlaceholder).stdout.trim()).toBe(`/${USERS}/johndoe?`);
        expect(scan(vtSeparateOpt).stdout).toContain(`/${OPT}/${OTHER}`);
        expect(scan(ffSeparateOpt).stdout).toContain(`/${OPT}/${OTHER}`);

        // 大量の VT を含む 1 行でも線形時間で処理して末尾の PII を検出する
        const manyVtResult = scan(`${'a\u000b'.repeat(5000)}${detected}`);
        expect(manyVtResult.status).toBe(1);
        expect(manyVtResult.stderr).toContain('PII detected');

        // UTF-16 差分（各区切りフィクスチャを独立実行し、PII_SCAN_UTF16_OUT に元の VT/FF を保持しつつ個別に検出診断を確認する）
        for (const [payload, expectedDiag] of [
          [vtBypass, `/${USERS}/johndoe?/../${OTHER}/project`],
          [ffBypass, `/${USERS}/johndoe?`],
          [vtTruncatedPlaceholder, `/${USERS}/johndoe?`],
          [vtDotDotBeforeSep, `/${USERS}/johndoe/..`],
          [ffDotDotBeforeSep, `/${USERS}/johndoe/..`],
          [vtEncodedDotDotBeforeSep, `/${USERS}/johndoe/%2e%2e`],
          [vtMultiUsername, `/${USERS}/johndoe?foo?bar/project`],
          [vtFfMultiUsername, `/${USERS}/johndoe?foo?bar/project`],
          [vtSeparateOpt, `/${OPT}/${OTHER}`],
          [ffSeparateOpt, `/${OPT}/${OTHER}`],
        ] as const) {
          rmSync(outPath, { force: true });
          writeFileSync(join(repository, 'staged.txt'), utf16le(payload, true));
          const added = spawnSync('git', ['add', 'staged.txt'], { cwd: repository, encoding: 'utf8', env: isolatedGitEnv() });
          if (added.status !== 0) throw new Error(added.stderr);

          const utf16Result = spawnSync('bash', [scriptPath], {
            cwd: repository,
            encoding: 'utf8',
            env: isolatedGitEnv({ PII_SCAN_UTF16_OUT: outPath }),
          });
          expect(utf16Result.status).toBe(1);
          expect(utf16Result.stderr).toContain('PII detected');
          expect(utf16Result.stdout).toContain(expectedDiag);

          const decodedLines = readFileSync(outPath, 'utf8').split('\n');
          expect(decodedLines).toContain(payload);
        }
      } finally {
        rmSync(outPath, { force: true });
      }
    }, 30000);

    it('UTF-16 の差分比較では孤立上位サロゲートとリテラル U+FFFD を区別し、出力時のみ U+FFFD へ変換する', () => {
      const repo = mkdtempSync(join(tmpdir(), 'pii-scan-utf16-surrogate-diff-'));
      const outPath = join(repo, 'surrogate-diff.out');
      try {
        const git = (...args: string[]) => {
          const r = spawnSync('git', args, { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
          if (r.status !== 0) throw new Error(r.stderr);
          return r;
        };
        git('init', '-q');
        git('config', 'user.email', 'test@example.com');
        git('config', 'user.name', 'Test');

        const target = join(repo, 'utf16-surrogate.txt');
        const literalFffd = Buffer.concat([
          Buffer.from([0xff, 0xfe]),
          Buffer.from(`\uFFFD ${detected}\n`, 'utf16le'),
        ]);
        const unpairedHigh = Buffer.concat([
          Buffer.from([0xff, 0xfe]),
          Buffer.from([0x00, 0xd8]), // 孤立上位サロゲート U+D800
          Buffer.from(` ${detected}\n`, 'utf16le'),
        ]);

        // リテラル U+FFFD を含む既存行をコミット
        writeFileSync(target, literalFffd);
        git('add', 'utf16-surrogate.txt');
        git('commit', '-qm', 'initial-fffd');

        // リテラル U+FFFD を孤立上位サロゲートへ変更 → 変更行として検出し、出力では U+FFFD に変換される
        writeFileSync(target, unpairedHigh);
        git('add', 'utf16-surrogate.txt');
        const toUnpaired = spawnSync('bash', [scriptPath], {
          cwd: repo,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_OUT: outPath }),
        });
        expect(toUnpaired.status).toBe(1);
        expect(toUnpaired.stderr).toContain('PII detected');
        const decodedText = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(outPath));
        expect(decodedText.split('\n')).toContain(`\uFFFD ${detected}`);

        // 逆に孤立上位サロゲートをコミット後にリテラル U+FFFD へ変更した場合も変更行として検出する
        git('commit', '-qm', 'unpaired-high');
        rmSync(outPath, { force: true });
        writeFileSync(target, literalFffd);
        git('add', 'utf16-surrogate.txt');
        const toLiteral = spawnSync('bash', [scriptPath], {
          cwd: repo,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_OUT: outPath }),
        });
        expect(toLiteral.status).toBe(1);
        expect(toLiteral.stderr).toContain('PII detected');
        const decodedLiteral = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(outPath));
        expect(decodedLiteral.split('\n')).toContain(`\uFFFD ${detected}`);
      } finally {
        rmSync(repo, { recursive: true, force: true });
      }
    });

    it('UTF-16 の差分比較では NUL と空白を区別し、NUL を空白に置換した行を検出する', () => {
      const repo = mkdtempSync(join(tmpdir(), 'pii-scan-utf16-nul-diff-'));
      try {
        const git = (...args: string[]) => {
          const r = spawnSync('git', args, { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
          if (r.status !== 0) throw new Error(r.stderr);
          return r;
        };
        git('init', '-q');
        git('config', 'user.email', 'test@example.com');
        git('config', 'user.name', 'Test');

        const target = join(repo, 'utf16-nul.txt');
        writeFileSync(target, utf16le(`prefix\u0000${detected}`, true));
        git('add', 'utf16-nul.txt');
        git('commit', '-qm', 'initial-nul');

        // NUL を含む既存行は変更せず無害な行のみ追記 → 実際の差分比較で未変更行として許可
        writeFileSync(target, utf16le(`prefix\u0000${detected}\nsafe line`, true));
        git('add', 'utf16-nul.txt');
        const unchanged = spawnSync('bash', [scriptPath], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
        expect(unchanged.status).toBe(0);
        expect(unchanged.stdout).toContain('PII check passed');

        // NUL を空白へ置換した行は差分として検出
        writeFileSync(target, utf16le(`prefix ${detected}`, true));
        git('add', 'utf16-nul.txt');
        const nulToSpace = spawnSync('bash', [scriptPath], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
        expect(nulToSpace.status).toBe(1);
        expect(nulToSpace.stderr).toContain('PII detected');
      } finally {
        rmSync(repo, { recursive: true, force: true });
      }
    });

    it('NUL 非含有の旧ファイルに含まれる生の 0xff バイトと UTF-16 の U+0000 を区別して検出し、旧ファイルの生バイト比較を保持する', () => {
      const repo = mkdtempSync(join(tmpdir(), 'pii-scan-utf16-ff-nul-'));
      try {
        const git = (...args: string[]) => {
          const r = spawnSync('git', args, { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
          if (r.status !== 0) throw new Error(r.stderr);
          return r;
        };
        git('init', '-q');
        git('config', 'user.email', 'test@example.com');
        git('config', 'user.name', 'Test');
        git('config', 'core.autocrlf', 'true');

        const target = join(repo, 'mixed.txt');
        const unchangedFf = `/${USERS}/bob/unchanged-ff`;
        const changedFf = `/${USERS}/${OTHER}/changed-ff`;
        // 旧ファイルは NUL 非含有で、未変更のパス行と生の 0xff バイトを含む行を持つ
        writeFileSync(
          target,
          Buffer.concat([Buffer.from(`${unchangedFf}\nprefix`), Buffer.from([0xff]), Buffer.from(`${changedFf}\n`)]),
        );
        git('add', 'mixed.txt');
        git('commit', '-qm', 'initial-raw-ff');

        // 0xff の位置を UTF-16 の U+0000 へ変更 → 変更行のみを検出し、未変更行は報告しない
        writeFileSync(target, utf16le(`${unchangedFf}\nprefix\u0000${changedFf}`, true));
        git('add', 'mixed.txt');
        const ffToNul = spawnSync('bash', [scriptPath], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
        expect(ffToNul.status).toBe(1);
        expect(ffToNul.stderr).toContain('PII detected');
        expect(ffToNul.stdout).toContain(changedFf);
        expect(ffToNul.stdout).not.toContain(unchangedFf);

        // 行末直前に U+0000 を追加した場合も autocrlf=true 下で CRLF 正規化されず変更行のみを検出し、未変更行は報告しない
        const unchangedEol = `/${USERS}/bob/unchanged-eol`;
        const changedEol = `/${USERS}/${OTHER}/changed-eol`;
        writeFileSync(target, Buffer.from(`${unchangedEol}\n${changedEol}\n`));
        git('add', 'mixed.txt');
        git('commit', '-qm', 'plain-eol');

        writeFileSync(target, utf16le(`${unchangedEol}\n${changedEol}\u0000`, true));
        git('add', 'mixed.txt');
        const eolNul = spawnSync('bash', [scriptPath], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
        expect(eolNul.status).toBe(1);
        expect(eolNul.stderr).toContain('PII detected');
        expect(eolNul.stdout).toContain(changedEol);
        expect(eolNul.stdout).not.toContain(unchangedEol);
      } finally {
        rmSync(repo, { recursive: true, force: true });
      }
    });

    it('UTF-16 の差分比較はバイト順変換で内容が完全一致する場合は許可し、新規追記がある場合は検出する', () => {
      const repo = mkdtempSync(join(tmpdir(), 'pii-scan-utf16-endian-diff-'));
      try {
        const git = (...args: string[]) => {
          const r = spawnSync('git', args, { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
          if (r.status !== 0) throw new Error(r.stderr);
          return r;
        };
        git('init', '-q');
        git('config', 'user.email', 'test@example.com');
        git('config', 'user.name', 'Test');

        const target = join(repo, 'utf16.txt');
        const addedPii = `${detected}\n/${USERS}/bob/project`;

        // 1. 両方 BOM なし (BE -> LE): 内容が完全一致する場合は許可し、追記がある場合は検出する
        writeFileSync(target, utf16be(detected, false));
        git('add', 'utf16.txt');
        git('commit', '-qm', 'no-bom-be');

        writeFileSync(target, utf16le(detected, false));
        git('add', 'utf16.txt');
        const noBomCrossUnchanged = spawnSync('bash', [scriptPath], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
        expect(noBomCrossUnchanged.status).toBe(0);
        expect(noBomCrossUnchanged.stdout).toContain('PII check passed');

        writeFileSync(target, utf16le(addedPii, false));
        git('add', 'utf16.txt');
        const noBomCrossAdded = spawnSync('bash', [scriptPath], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
        expect(noBomCrossAdded.status).toBe(1);
        expect(noBomCrossAdded.stderr).toContain('PII detected');

        // 2. old が BOM なし BE・new が BOM 付き LE: 内容が完全一致する場合は許可し、追記がある場合は検出する
        writeFileSync(target, utf16le(detected, true));
        git('add', 'utf16.txt');
        const addBomCrossUnchanged = spawnSync('bash', [scriptPath], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
        expect(addBomCrossUnchanged.status).toBe(0);
        expect(addBomCrossUnchanged.stdout).toContain('PII check passed');

        writeFileSync(target, utf16le(addedPii, true));
        git('add', 'utf16.txt');
        const addBomCrossAdded = spawnSync('bash', [scriptPath], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
        expect(addBomCrossAdded.status).toBe(1);
        expect(addBomCrossAdded.stderr).toContain('PII detected');

        // 3. old が BOM 付き BE・new が BOM なし LE: 内容が完全一致する場合は許可し、追記がある場合は検出する
        writeFileSync(target, utf16be(detected, true));
        git('add', 'utf16.txt');
        git('commit', '-qm', 'bom-be');

        writeFileSync(target, utf16le(detected, false));
        git('add', 'utf16.txt');
        const dropBomCrossUnchanged = spawnSync('bash', [scriptPath], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
        expect(dropBomCrossUnchanged.status).toBe(0);
        expect(dropBomCrossUnchanged.stdout).toContain('PII check passed');

        writeFileSync(target, utf16le(addedPii, false));
        git('add', 'utf16.txt');
        const dropBomCrossAdded = spawnSync('bash', [scriptPath], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
        expect(dropBomCrossAdded.status).toBe(1);
        expect(dropBomCrossAdded.stderr).toContain('PII detected');

        // 4. 同じバイト順（LE）で BOM を外し無害行だけ追記した場合は許可する
        writeFileSync(target, utf16le(detected, true));
        git('add', 'utf16.txt');
        git('commit', '-qm', 'bom-le');

        writeFileSync(target, utf16le(`${detected}\nsafe line`, false));
        git('add', 'utf16.txt');
        const dropBomSame = spawnSync('bash', [scriptPath], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
        expect(dropBomSame.status).toBe(0);
        expect(dropBomSame.stdout).toContain('PII check passed');

        // 5. 同じバイト順（LE）で BOM を付け無害行だけ追記した場合も許可する
        git('commit', '-qm', 'no-bom-le');

        writeFileSync(target, utf16le(`${detected}\nsafe line\nanother safe line`, true));
        git('add', 'utf16.txt');
        const addBomSame = spawnSync('bash', [scriptPath], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
        expect(addBomSame.status).toBe(0);
        expect(addBomSame.stdout).toContain('PII check passed');

        // 6. 双方 BOM 付きで UTF-16BE から UTF-16LE へバイト順のみ変換し内容が変わらない場合は許可する
        writeFileSync(target, utf16be(detected, true));
        git('add', 'utf16.txt');
        git('commit', '-qm', 'bom-be-for-swap');

        writeFileSync(target, utf16le(detected, true));
        git('add', 'utf16.txt');
        const swapBeToLeUnchanged = spawnSync('bash', [scriptPath], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
        expect(swapBeToLeUnchanged.status).toBe(0);
        expect(swapBeToLeUnchanged.stdout).toContain('PII check passed');

        // 7. 双方 BOM 付きでバイト順変換と同時に新規 PII を追加した場合は検出する
        writeFileSync(target, utf16le(addedPii, true));
        git('add', 'utf16.txt');
        const swapBeToLeAdded = spawnSync('bash', [scriptPath], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
        expect(swapBeToLeAdded.status).toBe(1);
        expect(swapBeToLeAdded.stderr).toContain('PII detected');

        // 8. 双方 BOM 付き・BOM なし混在で UTF-16LE から UTF-16BE へ変換した場合も、完全一致は許可し追記は検出する
        writeFileSync(target, utf16le(detected, true));
        git('add', 'utf16.txt');
        git('commit', '-qm', 'bom-le-for-swap');

        for (const newBom of [true, false]) {
          writeFileSync(target, utf16be(detected, newBom));
          git('add', 'utf16.txt');
          const unchanged = spawnSync('bash', [scriptPath], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
          expect(unchanged.status).toBe(0);
          expect(unchanged.stdout).toContain('PII check passed');

          writeFileSync(target, utf16be(addedPii, newBom));
          git('add', 'utf16.txt');
          const added = spawnSync('bash', [scriptPath], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
          expect(added.status).toBe(1);
          expect(added.stderr).toContain('PII detected');
        }

        writeFileSync(target, utf16le(detected, false));
        git('add', 'utf16.txt');
        git('commit', '-qm', 'no-bom-le-for-swap');

        for (const newBom of [true, false]) {
          writeFileSync(target, utf16be(detected, newBom));
          git('add', 'utf16.txt');
          const unchanged = spawnSync('bash', [scriptPath], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
          expect(unchanged.status).toBe(0);
          expect(unchanged.stdout).toContain('PII check passed');

          writeFileSync(target, utf16be(addedPii, newBom));
          git('add', 'utf16.txt');
          const added = spawnSync('bash', [scriptPath], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
          expect(added.status).toBe(1);
          expect(added.stderr).toContain('PII detected');
        }
      } finally {
        rmSync(repo, { recursive: true, force: true });
      }
    }, 15000);

    it('BOM なしファイルのバイト順変換時に file_endian 上書きを指定しても、変更前 blob は独立に復号して未変更テキストを許可し新規 PII は検出する', () => {
      const repo = mkdtempSync(join(tmpdir(), 'pii-scan-utf16-endian-override-'));
      try {
        const git = (...args: string[]) => {
          const r = spawnSync('git', args, { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
          if (r.status !== 0) throw new Error(r.stderr);
          return r;
        };
        git('init', '-q');
        git('config', 'user.email', 'test@example.com');
        git('config', 'user.name', 'Test');

        const target = join(repo, 'utf16.txt');
        const addedPii = `${detected}\n/${USERS}/bob/project`;

        writeFileSync(target, utf16be(detected, false));
        git('add', 'utf16.txt');
        git('commit', '-qm', 'no-bom-be-for-override');

        writeFileSync(target, utf16le(`${detected}\nsafe line`, false));
        git('add', 'utf16.txt');
        const overrideCrossUnchanged = spawnSync('bash', [scriptPath], {
          cwd: repo,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: 'utf16.txt=le' }),
        });
        expect(overrideCrossUnchanged.status).toBe(0);
        expect(overrideCrossUnchanged.stdout).toContain('PII check passed');

        writeFileSync(target, utf16le(addedPii, false));
        git('add', 'utf16.txt');
        const overrideCrossAdded = spawnSync('bash', [scriptPath], {
          cwd: repo,
          encoding: 'utf8',
          env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: 'utf16.txt=le' }),
        });
        expect(overrideCrossAdded.status).toBe(1);
        expect(overrideCrossAdded.stderr).toContain('PII detected');
        expect(overrideCrossAdded.stdout).toContain(`/${USERS}/bob/project`);
        expect(overrideCrossAdded.stdout).not.toContain(detected);
      } finally {
        rmSync(repo, { recursive: true, force: true });
      }
    });

    it('UTF-16 のバイト順変換と同時に無害な行を追記しても未変更の行は保持し、新規 PII の追記は検出する', () => {
      const repo = mkdtempSync(join(tmpdir(), 'pii-scan-utf16-endian-partial-'));
      try {
        const git = (...args: string[]) => {
          const r = spawnSync('git', args, { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
          if (r.status !== 0) throw new Error(r.stderr);
          return r;
        };
        git('init', '-q');
        git('config', 'user.email', 'test@example.com');
        git('config', 'user.name', 'Test');

        const target = join(repo, 'utf16.txt');
        const encoders = { le: utf16le, be: utf16be } as const;
        for (const [oldOrder, newOrder] of [['be', 'le'], ['le', 'be']] as const) {
          for (const oldBom of [true, false]) {
            for (const newBom of [true, false]) {
              writeFileSync(target, encoders[oldOrder](`existing ${detected}`, oldBom));
              git('add', 'utf16.txt');
              git('commit', '-q', '--allow-empty', '-m', `${oldOrder}-${oldBom}`);

              // 既存行は変えずバイト順だけ変え、無害な行を追記 → 許可
              writeFileSync(target, encoders[newOrder](`existing ${detected}\nsafe addition`, newBom));
              git('add', 'utf16.txt');
              const safe = spawnSync('bash', [scriptPath], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
              expect({ oldOrder, oldBom, newBom, status: safe.status }).toEqual({ oldOrder, oldBom, newBom, status: 0 });
              expect(safe.stdout).toContain('PII check passed');

              // バイト順変換と同時に新規 PII を追記 → 検出
              writeFileSync(target, encoders[newOrder](`existing ${detected}\nadded /${USERS}/bob/project`, newBom));
              git('add', 'utf16.txt');
              const added = spawnSync('bash', [scriptPath], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
              expect({ oldOrder, oldBom, newBom, status: added.status }).toEqual({ oldOrder, oldBom, newBom, status: 1 });
              expect(added.stdout).toContain(`/${USERS}/bob/project`);
              expect(added.stdout).not.toContain(detected);
            }
          }
        }

        // BOM なし UTF-16LE で旧ファイルの BE 解釈にパス相当の文字列があっても、LE で新規追加されたパスを抑制しない
        const newlyAdded = `/${USERS}/bob/project`;
        const beLf = Buffer.from([0x00, 0x0a]);
        const leLf = Buffer.from([0x0a, 0x00]);
        const oppositeEndianPayload = Buffer.concat([beLf, utf16be(newlyAdded, false)]);
        const baseLe = Buffer.concat([utf16le('existing safe line', false), oppositeEndianPayload]);
        const updatedLe = Buffer.concat([baseLe, leLf, utf16le(newlyAdded, false)]);
        expect(Buffer.from(baseLe).swap16().toString('utf16le').split('\n')).toContain(newlyAdded);
        expect(updatedLe.toString('utf16le').split('\n')).toContain(newlyAdded);
        writeFileSync(target, baseLe);
        git('add', 'utf16.txt');
        git('commit', '-q', '--allow-empty', '-m', 'bomless-le-opposite-endian-payload');

        writeFileSync(target, updatedLe);
        git('add', 'utf16.txt');
        const leAdded = spawnSync('bash', [scriptPath], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
        expect(leAdded.status).toBe(1);
        expect(leAdded.stdout).toContain(newlyAdded);
      } finally {
        rmSync(repo, { recursive: true, force: true });
      }
    }, 15000);
  });

  it('親シェルの LC_ALL を変更せず一時ファイルを残さない', () => {
    const scratchTmp = mkdtempSync(join(tmpdir(), 'pii-scan-tmp-'));
    try {
      for (const [text, expectedStatus] of [
        [`/${USERS}/johndoe/project`, 0],
        [`/${USERS}/${OTHER}/project`, 1],
      ] as const) {
        writeFileSync(join(repository, 'staged.txt'), `${text}\n`);
        const added = spawnSync('git', ['add', 'staged.txt'], { cwd: repository, encoding: 'utf8', env: isolatedGitEnv() });
        if (added.status !== 0) throw new Error(added.stderr);

        const result = spawnSync(
          'bash',
          ['-c', 'export LC_ALL=en_US.UTF-8; source "$1"; rc=$?; printf "LC_ALL=%s RC=%s\\n" "${LC_ALL-}" "$rc"', '_', scriptPath],
          { cwd: repository, encoding: 'utf8', env: isolatedGitEnv({ TMPDIR: scratchTmp }) },
        );

        expect(result.status).toBe(0);
        expect(result.stdout).toContain(`LC_ALL=en_US.UTF-8 RC=${expectedStatus}`);
        expect(readdirSync(scratchTmp)).toEqual([]);
      }
    } finally {
      rmSync(scratchTmp, { recursive: true, force: true });
    }
  });
});

describe('isolatedGitEnv', () => {
  it('親環境の Git 設定・属性・スキャナ変数を隔離しつつ、空のグローバル設定・属性隔離と明示的な overrides を保持する', () => {
    const prevEndian = process.env.PII_SCAN_UTF16_ENDIAN;
    const prevOut = process.env.PII_SCAN_UTF16_OUT;
    const prevGlobal = process.env.GIT_CONFIG_GLOBAL;
    const prevSystem = process.env.GIT_CONFIG_SYSTEM;
    const prevNoSystem = process.env.GIT_CONFIG_NOSYSTEM;
    const prevAttrNoSystem = process.env.GIT_ATTR_NOSYSTEM;
    const prevAttrSource = process.env.GIT_ATTR_SOURCE;
    const prevConfigCount = process.env.GIT_CONFIG_COUNT;
    const prevConfigKey1 = process.env.GIT_CONFIG_KEY_1;
    const prevConfigValue1 = process.env.GIT_CONFIG_VALUE_1;
    const prevTemplateDir = process.env.GIT_TEMPLATE_DIR;
    const prevLiteralPathspecs = process.env.GIT_LITERAL_PATHSPECS;
    const prevAuthorName = process.env.GIT_AUTHOR_NAME;
    const prevAuthorEmail = process.env.GIT_AUTHOR_EMAIL;
    const prevAuthorDate = process.env.GIT_AUTHOR_DATE;
    const prevCommitterName = process.env.GIT_COMMITTER_NAME;
    const prevCommitterEmail = process.env.GIT_COMMITTER_EMAIL;
    const prevCommitterDate = process.env.GIT_COMMITTER_DATE;
    process.env.PII_SCAN_UTF16_ENDIAN = 'be';
    process.env.PII_SCAN_UTF16_OUT = '/tmp/inherited.out';
    process.env.GIT_CONFIG_GLOBAL = '/tmp/user-gitconfig';
    process.env.GIT_CONFIG_SYSTEM = '/tmp/system-gitconfig';
    process.env.GIT_CONFIG_NOSYSTEM = '0';
    process.env.GIT_ATTR_NOSYSTEM = '0';
    process.env.GIT_ATTR_SOURCE = 'HEAD';
    process.env.GIT_CONFIG_COUNT = '2';
    process.env.GIT_CONFIG_KEY_1 = 'core.autocrlf';
    process.env.GIT_CONFIG_VALUE_1 = 'true';
    process.env.GIT_TEMPLATE_DIR = '/tmp/custom-git-template';
    process.env.GIT_LITERAL_PATHSPECS = '1';
    process.env.GIT_AUTHOR_NAME = 'Inherited Author';
    process.env.GIT_AUTHOR_EMAIL = 'inherited-author@example.com';
    process.env.GIT_AUTHOR_DATE = '2000-01-01T00:00:00Z';
    process.env.GIT_COMMITTER_NAME = 'Inherited Committer';
    process.env.GIT_COMMITTER_EMAIL = 'inherited-committer@example.com';
    process.env.GIT_COMMITTER_DATE = '2000-01-02T00:00:00Z';
    try {
      const cleaned = isolatedGitEnv();
      expect(cleaned.PII_SCAN_UTF16_ENDIAN).toBeUndefined();
      expect(cleaned.PII_SCAN_UTF16_OUT).toBeUndefined();
      expect(cleaned.GIT_CONFIG_SYSTEM).toBeUndefined();
      expect(cleaned.GIT_CONFIG_KEY_1).toBeUndefined();
      expect(cleaned.GIT_CONFIG_VALUE_1).toBeUndefined();
      expect(cleaned.GIT_TEMPLATE_DIR).toBeUndefined();
      expect(cleaned.GIT_LITERAL_PATHSPECS).toBeUndefined();
      expect(cleaned.GIT_AUTHOR_NAME).toBeUndefined();
      expect(cleaned.GIT_AUTHOR_EMAIL).toBeUndefined();
      expect(cleaned.GIT_AUTHOR_DATE).toBeUndefined();
      expect(cleaned.GIT_COMMITTER_NAME).toBeUndefined();
      expect(cleaned.GIT_COMMITTER_EMAIL).toBeUndefined();
      expect(cleaned.GIT_COMMITTER_DATE).toBeUndefined();
      expect(cleaned.GIT_CONFIG_GLOBAL).toBe(EMPTY_GIT_CONFIG);
      expect(cleaned.GIT_CONFIG_NOSYSTEM).toBe('1');
      expect(cleaned.GIT_ATTR_NOSYSTEM).toBe('1');
      expect(cleaned.GIT_ATTR_SOURCE).toBeUndefined();
      expect(cleaned.GIT_CONFIG_COUNT).toBe('1');
      expect(cleaned.GIT_CONFIG_KEY_0).toBe('core.attributesFile');
      expect(cleaned.GIT_CONFIG_VALUE_0).toBe(EMPTY_GIT_CONFIG);

      const overridden = isolatedGitEnv({
        PII_SCAN_UTF16_ENDIAN: 'le',
        PII_SCAN_UTF16_OUT: '/tmp/explicit.out',
        GIT_ATTR_SOURCE: 'HEAD:custom-attrs',
        GIT_AUTHOR_NAME: 'Explicit Author',
        GIT_COMMITTER_DATE: '2026-01-01T00:00:00Z',
      });
      expect(overridden.PII_SCAN_UTF16_ENDIAN).toBe('le');
      expect(overridden.PII_SCAN_UTF16_OUT).toBe('/tmp/explicit.out');
      expect(overridden.GIT_ATTR_SOURCE).toBe('HEAD:custom-attrs');
      expect(overridden.GIT_AUTHOR_NAME).toBe('Explicit Author');
      expect(overridden.GIT_AUTHOR_EMAIL).toBeUndefined();
      expect(overridden.GIT_AUTHOR_DATE).toBeUndefined();
      expect(overridden.GIT_COMMITTER_NAME).toBeUndefined();
      expect(overridden.GIT_COMMITTER_EMAIL).toBeUndefined();
      expect(overridden.GIT_COMMITTER_DATE).toBe('2026-01-01T00:00:00Z');
      expect(overridden.GIT_TEMPLATE_DIR).toBeUndefined();
      expect(overridden.GIT_LITERAL_PATHSPECS).toBeUndefined();
      expect(overridden.GIT_CONFIG_GLOBAL).toBe(EMPTY_GIT_CONFIG);
      expect(overridden.GIT_CONFIG_NOSYSTEM).toBe('1');
      expect(overridden.GIT_ATTR_NOSYSTEM).toBe('1');
      expect(overridden.GIT_CONFIG_COUNT).toBe('1');
      expect(overridden.GIT_CONFIG_KEY_0).toBe('core.attributesFile');
      expect(overridden.GIT_CONFIG_VALUE_0).toBe(EMPTY_GIT_CONFIG);
    } finally {
      if (prevEndian === undefined) delete process.env.PII_SCAN_UTF16_ENDIAN;
      else process.env.PII_SCAN_UTF16_ENDIAN = prevEndian;
      if (prevOut === undefined) delete process.env.PII_SCAN_UTF16_OUT;
      else process.env.PII_SCAN_UTF16_OUT = prevOut;
      if (prevGlobal === undefined) delete process.env.GIT_CONFIG_GLOBAL;
      else process.env.GIT_CONFIG_GLOBAL = prevGlobal;
      if (prevSystem === undefined) delete process.env.GIT_CONFIG_SYSTEM;
      else process.env.GIT_CONFIG_SYSTEM = prevSystem;
      if (prevNoSystem === undefined) delete process.env.GIT_CONFIG_NOSYSTEM;
      else process.env.GIT_CONFIG_NOSYSTEM = prevNoSystem;
      if (prevAttrNoSystem === undefined) delete process.env.GIT_ATTR_NOSYSTEM;
      else process.env.GIT_ATTR_NOSYSTEM = prevAttrNoSystem;
      if (prevAttrSource === undefined) delete process.env.GIT_ATTR_SOURCE;
      else process.env.GIT_ATTR_SOURCE = prevAttrSource;
      if (prevConfigCount === undefined) delete process.env.GIT_CONFIG_COUNT;
      else process.env.GIT_CONFIG_COUNT = prevConfigCount;
      if (prevConfigKey1 === undefined) delete process.env.GIT_CONFIG_KEY_1;
      else process.env.GIT_CONFIG_KEY_1 = prevConfigKey1;
      if (prevConfigValue1 === undefined) delete process.env.GIT_CONFIG_VALUE_1;
      else process.env.GIT_CONFIG_VALUE_1 = prevConfigValue1;
      if (prevTemplateDir === undefined) delete process.env.GIT_TEMPLATE_DIR;
      else process.env.GIT_TEMPLATE_DIR = prevTemplateDir;
      if (prevLiteralPathspecs === undefined) delete process.env.GIT_LITERAL_PATHSPECS;
      else process.env.GIT_LITERAL_PATHSPECS = prevLiteralPathspecs;
      if (prevAuthorName === undefined) delete process.env.GIT_AUTHOR_NAME;
      else process.env.GIT_AUTHOR_NAME = prevAuthorName;
      if (prevAuthorEmail === undefined) delete process.env.GIT_AUTHOR_EMAIL;
      else process.env.GIT_AUTHOR_EMAIL = prevAuthorEmail;
      if (prevAuthorDate === undefined) delete process.env.GIT_AUTHOR_DATE;
      else process.env.GIT_AUTHOR_DATE = prevAuthorDate;
      if (prevCommitterName === undefined) delete process.env.GIT_COMMITTER_NAME;
      else process.env.GIT_COMMITTER_NAME = prevCommitterName;
      if (prevCommitterEmail === undefined) delete process.env.GIT_COMMITTER_EMAIL;
      else process.env.GIT_COMMITTER_EMAIL = prevCommitterEmail;
      if (prevCommitterDate === undefined) delete process.env.GIT_COMMITTER_DATE;
      else process.env.GIT_COMMITTER_DATE = prevCommitterDate;
    }
  });
});

describe('PII 検査の同期', () => {
  it('.claude と .gemini のルールが一致する', () => {
    const [claude, gemini] = SOURCES.slice(0, 2).map(([source]) => readFileSync(source));

    expect(gemini?.equals(claude as Buffer)).toBe(true);
  });

  it.each(SOURCES.map(([source, scans]) => [source, scans] as const))('%s は正本と一致する', (source, scans) => {
    const [canonical] = extractScans(CANONICAL);

    const found = extractScans(source);

    expect(canonical).toBeDefined();
    expect(found).toEqual(Array.from({ length: scans }, () => canonical as string));
  });

  it('PII 検査を収録する文書はすべて同期対象か明示的な対象外である', () => {
    const roots = ['.claude', '.gemini', '.agents'];
    const listed = spawnSync('git', ['grep', '-l', 'PII check passed', '--', ...roots], { encoding: 'utf8' });

    const documents = listed.stdout.trim().split('\n').sort();

    expect(listed.status).toBe(0);
    expect(documents).toEqual([...SOURCES.map(([source]) => source), ...EXCLUDED].sort());
  });
});

describe('pre-commit フックのトランケートマーカー検査', () => {
  const preCommitHook = resolve('.githooks/pre-commit');
  const canonicalRule = resolve(CANONICAL);
  // このテスト自身がトランケートマーカー検査に検出されないよう連結で組み立てる
  const markerBracket = '[' + 'truncated]';
  const markerAngle = '<' + 'truncated>';
  const markerFoundDiagnostic = 'トランケート（省略マーカー）がコミット対象に含まれています';
  let repository = '';

  function runHook(content: string | Buffer) {
    writeFileSync(join(repository, 'staged.txt'), typeof content === 'string' ? `${content}\n` : content);
    const added = spawnSync('git', ['add', 'staged.txt'], { cwd: repository, encoding: 'utf8', env: isolatedGitEnv() });
    if (added.status !== 0) throw new Error(added.stderr);
    return spawnSync('bash', [preCommitHook], { cwd: repository, encoding: 'utf8', env: isolatedGitEnv() });
  }

  beforeAll(() => {
    repository = mkdtempSync(join(tmpdir(), 'pre-commit-hook-'));
    const initialized = spawnSync('git', ['init', '-q'], { cwd: repository, encoding: 'utf8', env: isolatedGitEnv() });
    if (initialized.status !== 0) throw new Error(initialized.stderr);
    mkdirSync(join(repository, '.claude', 'rules'), { recursive: true });
    copyFileSync(canonicalRule, join(repository, CANONICAL));
    const staged = spawnSync('git', ['add', CANONICAL], { cwd: repository, encoding: 'utf8', env: isolatedGitEnv() });
    if (staged.status !== 0) throw new Error(staged.stderr);
  });

  afterAll(() => {
    rmSync(repository, { recursive: true, force: true });
  });

  it.each([
    ['UTF-8 の省略マーカー', `preview ${markerBracket}`],
    ['BOM 付き UTF-16LE の省略マーカー', utf16le(`preview ${markerBracket}`, true)],
    ['BOM 付き UTF-16BE の省略マーカー', utf16be(`preview ${markerAngle}`, true)],
    ['BOM なし UTF-16LE の省略マーカー', utf16le(`line1\rpreview ${markerBracket}`, false)],
    ['BOM なし UTF-16BE の省略マーカー', utf16be(`line1\r\npreview ${markerBracket}`, false)],
    ['NUL 偏りのある BOM なし UTF-16LE の省略マーカー', utf16le(`${'\u3000'.repeat(40)}\npreview ${markerBracket}`, false)],
    ['NUL 偏りのある BOM なし UTF-16BE の省略マーカー', utf16be(`${'\u3000'.repeat(40)}\npreview ${markerAngle}`, false)],
  ])('検出する: %s', (_name, content) => {
    const result = runHook(content);

    expect(result.status).toBe(1);
    expect(result.stderr).toContain(markerFoundDiagnostic);
  });

  it.each([
    ['通常の UTF-8 テキスト', 'clean content without markers'],
    ['通常の UTF-16LE テキスト', utf16le('clean utf16 content', true)],
  ])('許可する: %s', (_name, content) => {
    const result = runHook(content);

    expect(result.status).toBe(0);
  });

  it('UTF-16 のリテラル U+FFFD を孤立上位サロゲートへ変えたトランケートマーカー行も差分として検出し、未変更の既存行への無害追記は許可する', () => {
    const repo = mkdtempSync(join(tmpdir(), 'pre-commit-surrogate-trunc-'));
    try {
      const git = (...args: string[]) => {
        const r = spawnSync('git', args, { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
        if (r.status !== 0) throw new Error(r.stderr);
        return r;
      };
      git('init', '-q');
      git('config', 'user.email', 'test@example.com');
      git('config', 'user.name', 'Test');
      mkdirSync(join(repo, '.claude', 'rules'), { recursive: true });
      copyFileSync(canonicalRule, join(repo, CANONICAL));

      const target = join(repo, 'utf16.txt');
      writeFileSync(target, Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(`\uFFFD ${markerBracket}\n`, 'utf16le')]));
      git('add', CANONICAL, 'utf16.txt');
      git('commit', '-qm', 'initial');

      // リテラル U+FFFD を孤立上位サロゲートへ変更 → 変更行としてトランケートマーカーを検出する
      const malformedFixture = Buffer.concat([
        Buffer.from([0xff, 0xfe]),
        Buffer.from([0x00, 0xd8]),
        Buffer.from(` ${markerBracket}\n`, 'utf16le'),
      ]);
      writeFileSync(target, malformedFixture);
      git('add', 'utf16.txt');
      const result = spawnSync('bash', [preCommitHook], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain(markerFoundDiagnostic);

      // 不正 UTF-16 マーカー行をコミット済みとした上で無害行のみ追記 → 未変更の既存行は再検出せず許可する
      git('commit', '-qm', 'unpaired-surrogate-marker');
      writeFileSync(target, Buffer.concat([malformedFixture, Buffer.from('clean appended line\n', 'utf16le')]));
      git('add', 'utf16.txt');
      const unchangedControl = spawnSync('bash', [preCommitHook], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
      expect(unchangedControl.status).toBe(0);
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });

  it('引き継がれたグローバル単一値 PII_SCAN_UTF16_ENDIAN ではフックの走査を狭められない', () => {
    writeFileSync(join(repository, 'staged.txt'), utf16be(`preview ${markerBracket}`, false));
    const added = spawnSync('git', ['add', 'staged.txt'], { cwd: repository, encoding: 'utf8', env: isolatedGitEnv() });
    if (added.status !== 0) throw new Error(added.stderr);

    const inheritedNarrow = spawnSync('bash', [preCommitHook], {
      cwd: repository,
      encoding: 'utf8',
      env: isolatedGitEnv({ PII_SCAN_UTF16_ENDIAN: 'le' }),
    });
    expect(inheritedNarrow.status).toBe(1);
    expect(inheritedNarrow.stderr).toContain('PII_SCAN_UTF16_ENDIAN');
  });

  it('ワーキングツリーの未ステージ改ざんでは PII 検査をバイパスできない', () => {
    const rulePath = join(repository, CANONICAL);
    try {
      // ワーキングツリー上のルールだけを無害なスクリプトに改ざん（ステージしない）
      writeFileSync(rulePath, '# >>> pii-scan\necho "PII check passed"\n# <<< pii-scan\n');

      const result = runHook(`/${USERS}/${OTHER}/project`);

      expect(result.status).toBe(1);
      expect(result.stderr).toContain('PII');
    } finally {
      copyFileSync(canonicalRule, rulePath);
    }
  });

  it('Git インデックスにルールファイルがない場合は失敗する', () => {
    const repo = mkdtempSync(join(tmpdir(), 'pre-commit-missing-rule-'));
    try {
      const initialized = spawnSync('git', ['init', '-q'], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
      if (initialized.status !== 0) throw new Error(initialized.stderr);
      mkdirSync(join(repo, '.claude', 'rules'), { recursive: true });
      copyFileSync(canonicalRule, join(repo, CANONICAL));
      writeFileSync(join(repo, 'staged.txt'), 'clean content\n');
      const added = spawnSync('git', ['add', 'staged.txt'], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });
      if (added.status !== 0) throw new Error(added.stderr);

      const result = spawnSync('bash', [preCommitHook], { cwd: repo, encoding: 'utf8', env: isolatedGitEnv() });

      expect(result.status).toBe(1);
      expect(result.stderr).toContain('Git インデックス');
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });
});
