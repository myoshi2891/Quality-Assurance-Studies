---
paths:
  - "app/**/*.ts"
  - "app/**/*.tsx"
  - "components/**/*.ts"
  - "components/**/*.tsx"
  - "lib/**/*.ts"
  - "tests/**/*.test.ts"
  - "tests/**/*.test.tsx"
---

# TDD 必須サイクル & コミット分割ルール

(最終更新日: 2026-12-12)

プロジェクトの品質とトレーサビリティを担保するため、以下の TDD サイクルおよびコミット分割を**絶対的な強制ルール**として適用する。

## 核心原則

<ai_agent_directive>
**AI エージェントへの厳格な指示**:

1. **Red（テスト失敗）フェーズを経ないコード実装は「未完了」とみなす。** 実装コードを書く前に、必ず失敗するテストをコミットすること。
2. **一括コミットの禁止。** 「テスト + 実装 + ドキュメント」を一つのコミットにまとめることは重大な規約違反である。
3. **違反検知時は即時報告。** サイクルを飛ばしたことに気づいた場合、独断で `git reset` 等を実行せず、直ちにユーザーへ報告し、承認を得たうえでリカバリ手順を実施すること（詳細は「違反時の対応」を参照）。
</ai_agent_directive>

## 全コミット共通の必須検証（PII スキャン）

Red / Green / Refactor / Docs Sync のいずれのコミットであっても、`git commit` の直前に必ず以下を実行する。
検出時は終了コード 1 で失敗させ、コミットを中止すること（走査本体は `.claude/rules/no-absolute-paths.md` の正本と同一。grep パターン自身が自己一致しないよう文字クラスで 1 文字を分割している）。

```bash
# >>> pii-scan
(
# 各段階の失敗を「該当なし」と区別する: git / awk の失敗は pipefail で検出し、grep は 1（該当なし）のみを正常とみなす
# --text でバイナリ扱いのファイルも中身を差分に含め、NUL は空白に置き換えて awk が行を途中で打ち切らないようにする（UTF-16 の検出は下の復号で行う）
# サブシェル内で LC_ALL=C を設定してバイト単位に処理し、ロケールによる差をなくす（呼び出し元のシェルには影響しない。UTF-8 ロケールの macOS tr / awk は BOM などの不正なバイト列で失敗する）
export LC_ALL=C
if ! scan_input=$(mktemp); then
  echo "temp file creation failed — abort commit" >&2
  exit 1
fi
old_le=$(mktemp) && old_be=$(mktemp) && new_le=$(mktemp) && new_be=$(mktemp) && new_dec=$(mktemp) && added_dec=$(mktemp) && added_same=$(mktemp) && added_cross=$(mktemp) || { echo "temp file creation failed — abort commit" >&2; exit 1; }
trap 'rm -f "$scan_input" "$old_le" "$old_be" "$new_le" "$new_be" "$new_dec" "$added_dec" "$added_same" "$added_cross"' EXIT
norm_vtff='
  function emit_vtff(s, parts, in_path, n, i) {
    n = split(s, parts, /[\013\014]+/)
    if (n == 1) { print s; return }
    in_path[n] = 0
    for (i = n - 1; i >= 1; i--) {
      if (parts[i + 1] ~ /^[^:[:space:]"'\''`<>]*(\/|\\|%2[fF]|%5[cC])/) in_path[i] = 1
      else if (in_path[i + 1] && parts[i + 1] ~ /^[^:[:space:]"'\''`<>]*$/) in_path[i] = 1
      else in_path[i] = 0
    }
    for (i = 1; i < n; i++) {
      if (!in_path[i]) printf "%s\n", parts[i]
      else if (parts[i + 1] ~ /^(\/|\\|%2[fF]|%5[cC])/ && parts[i + 1] !~ /^(\/|\\|%2[fF]|%5[cC])(\.|%2[eE])(\.|%2[eE])(\/|\\|%2[fF]|%5[cC]|$)/) printf "%s?\n", parts[i]
      else printf "%s?", parts[i]
    }
    print parts[n]
  }
'
if ! (set -o pipefail; git diff --cached --no-color --no-ext-diff --no-textconv --text | tr '\000' ' ' | awk "$norm_vtff"'/^diff --/{h=1; next} /^@@/{h=0; next} h{next} /^\+/{emit_vtff(substr($0, 2))}') > "$scan_input"; then
  echo "diff extraction failed — abort commit" >&2
  exit 1
fi
# UTF-16 のファイルは 1 文字が 2 バイトのため、差分の追加行のままではパスの文字列として一致しない
# NUL を含むステージ済み blob は git cat-file でオブジェクト ID から直接読み出し（textconv・フィルター・パス名の解釈に依存しない）、変更前 blob との復号差分から追加行だけを走査対象へ加える
# 復号は iconv を使わず od と awk で行い、環境による差をなくす。BOM があればそのバイト順だけ、なければ既定では LE・BE の両方を使う（曖昧な BOM なしファイルの誤検出を避けたい場合は PII_SCAN_UTF16_ENDIAN に path=le|be|both または hex:<16進パス>=le|be|both を改行区切りで指定すると該当のステージ済みファイルだけに適用され、他ファイルおよび変更前 blob の復号は両方のバイト順で走査する。未ステージのパス指定や改行を含むパスが混在する曖昧な生テキスト指定は拒否し、単一値 le|be は複数の BOM なし UTF-16 ファイルがステージされている混在入力を拒否する。PNG 等の非 UTF-16 バイナリは BOM なし UTF-16 として数えず両方のバイト順で走査し、NUL が多い BOM なしファイルは曖昧さ判定に含めつつ単一値指定時は両方のバイト順で保守的に走査する）。変更前 blob との差分は BOM 等で変更前バイト順が確定する場合はその復号結果との追加行を採用し、双方を復号した場合は追加行数が少ない側を採用する（同数で曖昧な場合は両方の追加行を保持し、追加されたパスを黙って落とさない）
# 復号時は有効なサロゲートペアを UTF-8 の 4 バイト文字へ結合する。U+0000 は NUL 非含有の変更前 blob に残る生の 0xff バイト等と衝突せず CRLF 正規化も受けない CR+0xff（\015\377）で表し、孤立サロゲートも同様にリテラル U+FFFD や生のバイト列と区別できる CR+4桁16進（\015d800〜\015dfff）で表して差分比較し、追加行の復号出力時のみ U+0000 は空白・孤立サロゲートは U+FFFD へ変換する。各文字を保持して変更前との差分で異なる文字の変更も検出できるようにし、追加行のみ ASCII 以外を ? に正規化し、パス内部の VT/FF はパス文脈を保ったまま ?（別パス先頭の前は ?+改行）・パス外の VT/FF は改行で区切ってパス走査へ渡す。サブモジュール（160000）は blob ではないため除外する
tab=$(printf '\t')
if ! blobs=$(set -o pipefail; git diff --cached --raw --no-abbrev --no-renames --diff-filter=d -z | od -An -v -tx1 | awk '
  function hex(h) { return (index("0123456789abcdef", substr(h, 1, 1)) - 1) * 16 + index("0123456789abcdef", substr(h, 2, 1)) - 1 }
  {
    for (i = 1; i <= NF; i++) {
      if ($i == "00") {
        if (part == 0) {
          part = 1
        } else {
          split(meta, m, " ")
          if (m[1] ~ /^:/ && m[2] != "160000") print (m[1] == ":160000" ? "0" : m[3]) "\t" m[4] "\t" phex
          meta = ""; phex = ""; part = 0
        }
      } else if (part == 0) {
        meta = meta sprintf("%c", hex($i))
      } else {
        phex = phex $i
      }
    }
  }
'); then
  echo "staged blob listing failed — abort commit" >&2
  exit 1
fi
if ! utf16_endian_parsed=$(PII_ENDIAN_SPEC="${PII_SCAN_UTF16_ENDIAN-}" awk '
  function has_nl_hex(h, k) {
    for (k = 1; k <= length(h); k += 2) if (substr(h, k, 2) == "0a") return 1
    return 0
  }
  function norm_hex_path(h) {
    while (substr(h, 1, 4) == "2e2f") h = substr(h, 5)
    return h
  }
  function str_to_hex(s, k, r) {
    r = ""
    for (k = 1; k <= length(s); k++) r = r ord[substr(s, k, 1)]
    return r
  }
  BEGIN {
    for (k = 1; k < 256; k++) ord[sprintf("%c", k)] = sprintf("%02x", k)
    FS = "\t"
  }
  $3 != "" {
    bh = norm_hex_path(tolower($3))
    staged[bh] = 1
    if (has_nl_hex(bh)) has_staged_nl = 1
  }
  END {
    spec = ENVIRON["PII_ENDIAN_SPEC"]
    if (spec == "") { print "global\tboth"; exit 0 }
    low = tolower(spec)
    if (low == "both" || low == "le" || low == "be") { print "global\t" low; exit 0 }
    has_spec_nl = (index(spec, "\n") > 0)
    n = split(spec, lines, "\n")
    valid = 0
    has_raw = 0
    for (i = 1; i <= n; i++) {
      line = lines[i]
      if (line == "") continue
      eq = 0
      for (j = length(line); j >= 1; j--) {
        if (substr(line, j, 1) == "=") { eq = j; break }
      }
      if (eq <= 1) exit 1
      p = substr(line, 1, eq - 1)
      v = tolower(substr(line, eq + 1))
      if (v != "le" && v != "be" && v != "both") exit 1
      if (substr(p, 1, 4) == "hex:") {
        ph = substr(p, 5)
        if (ph == "" || ph !~ /^([0-9A-Fa-f][0-9A-Fa-f])+$/) exit 1
        ph = norm_hex_path(tolower(ph))
        if (ph == "") exit 1
      } else {
        has_raw = 1
        while (sub(/^\.\//, "", p)) {}
        if (p == "") exit 1
        ph = str_to_hex(p)
      }
      if (!(ph in staged)) exit 1
      if ((ph in seen) && seen[ph] != v) exit 1
      seen[ph] = v
      valid++
    }
    if (valid == 0) exit 1
    if (has_staged_nl && has_spec_nl && has_raw) exit 1
    print "scoped\tboth"
  }
' <<EOF
$blobs
EOF
); then
  echo "invalid PII_SCAN_UTF16_ENDIAN (expected le, be, both, path=le|be|both, or hex:<path-hex>=le|be|both) — abort commit" >&2
  exit 1
fi
IFS="$tab" read -r utf16_endian_scope utf16_endian_global <<EOF
$utf16_endian_parsed
EOF
decode_utf16='
  function hex(h) { return (index("0123456789abcdef", substr(h, 1, 1)) - 1) * 16 + index("0123456789abcdef", substr(h, 2, 1)) - 1 }
  function flush(o, k, s) {
    s = ""
    for (k = 1; k <= cnt[o]; k++) { s = s chunk[o, k]; delete chunk[o, k] }
    if (o == "le") { print s buf[o] > le_out; opened["le"] = 1 }
    else { print s buf[o] > be_out; opened["be"] = 1 }
    cnt[o] = 0; buf[o] = ""
  }
  function put(o, u) {
    if (u >= 55296 && u <= 57343) buf[o] = buf[o] sprintf("%c%04x", 13, u)
    else if (u == 0) buf[o] = buf[o] sprintf("%c%c", 13, 255)
    else if (u < 128) buf[o] = buf[o] sprintf("%c", u)
    else if (u < 2048) buf[o] = buf[o] sprintf("%c%c", 192 + int(u / 64), 128 + (u % 64))
    else if (u < 65536) buf[o] = buf[o] sprintf("%c%c%c", 224 + int(u / 4096), 128 + int((u % 4096) / 64), 128 + (u % 64))
    else buf[o] = buf[o] sprintf("%c%c%c%c", 240 + int(u / 262144), 128 + int(u / 4096) % 64, 128 + int(u / 64) % 64, 128 + (u % 64))
    if (length(buf[o]) >= 64) { chunk[o, ++cnt[o]] = buf[o]; buf[o] = "" }
  }
  function emit(o, u) {
    if (u == 65279 && n == 1) return
    if (u >= 55296 && u <= 56319) {
      if (hi[o]) put(o, hi[o])
      hi[o] = u; return
    }
    if (u >= 56320 && u <= 57343 && hi[o]) {
      put(o, 65536 + (hi[o] - 55296) * 1024 + (u - 56320))
      hi[o] = 0; return
    }
    if (hi[o]) { put(o, hi[o]); hi[o] = 0 }
    if (u == 10 || u == 13) { flush(o); return }
    put(o, u)
  }
  function track(o, u) {
    if (u >= 55296 && u <= 56319) {
      if (thi[o]) bad[o]++
      thi[o] = 1; return
    }
    if (u >= 56320 && u <= 57343) {
      if (thi[o]) { thi[o] = 0; return }
      bad[o]++; return
    }
    if (thi[o]) { bad[o]++; thi[o] = 0 }
    if (u == 0) nul[o]++
    else if ((u >= 1 && u <= 8) || (u >= 14 && u <= 31) || u == 127 || u == 65534 || u == 65535) bad[o]++
  }
  BEGIN { le_out = ENVIRON["PII_LE_OUT"]; be_out = ENVIRON["PII_BE_OUT"]; default_mode = ENVIRON["PII_UTF16_ENDIAN"]; if (default_mode == "") default_mode = "both" }
  {
    for (i = 1; i <= NF; i++) {
      b = hex($i)
      if (n < 14) { head14 = head14 $i }
      if (n == 1) { head = substr(head14, 1, 4); mode = head == "fffe" ? "le" : (head == "feff" ? "be" : default_mode) }
      if (n % 2 == 0) { first = b } else {
        u_le = b * 256 + first
        u_be = first * 256 + b
        track("le", u_le)
        track("be", u_be)
        if (mode != "be") emit("le", u_le)
        if (mode != "le") emit("be", u_be)
      }
      n++
    }
  }
  END {
    if (thi["le"]) bad["le"]++
    if (thi["be"]) bad["be"]++
    if (hi["le"]) { put("le", hi["le"]); hi["le"] = 0 }
    if (hi["be"]) { put("be", hi["be"]); hi["be"] = 0 }
    if (cnt["le"] > 0 || buf["le"] != "") flush("le")
    if (cnt["be"] > 0 || buf["be"] != "") flush("be")
    if (opened["le"] && close(le_out) != 0) exit 1
    if (opened["be"] && close(be_out) != 0) exit 1
    if (head == "fffe" || head == "feff") { print "bom"; exit }
    units = int(n / 2)
    is_magic = (head14 ~ /^(89504e47|ffd8ff|47494638(37|39)61|255044462d|504b(0304|0506|0708)|1f8b08|52494646|7f454c46|0061736d|774f46(46|32)|feedface|feedfacf|cefaedfe|cffaedfe|cafebabe|28b52ffd|fd377a585a00|377abcaf271c|425a68|424d........00000000........|00000100|00000200|00010000|4f54544f)/)
    ok_le = (n >= 2 && n % 2 == 0 && !is_magic && bad["le"] * 50 <= units)
    ok_be = (n >= 2 && n % 2 == 0 && !is_magic && bad["be"] * 50 <= units)
    if (ok_le || ok_be) {
      print (nul["le"] * 10 <= units && nul["be"] * 10 <= units) ? "bomless" : "bomless-nul"
    } else {
      print "binary"
    }
  }
'
bomless_count=0
while IFS="$tab" read -r old_blob new_blob blob_path_hex; do
  [ -n "$new_blob" ] || continue
  if ! size=$(git cat-file -s "$new_blob") || ! kept=$(set -o pipefail; git cat-file blob "$new_blob" | tr -d '\000' | wc -c); then
    echo "staged blob read failed — abort commit" >&2
    exit 1
  fi
  [ "$((size))" -ne "$((kept))" ] || continue
  if [ "$utf16_endian_scope" = "scoped" ]; then
    if ! file_endian=$(PII_ENDIAN_SPEC="${PII_SCAN_UTF16_ENDIAN-}" PII_TARGET_PATH_HEX="$blob_path_hex" awk '
      function norm_hex_path(h) {
        while (substr(h, 1, 4) == "2e2f") h = substr(h, 5)
        return h
      }
      function str_to_hex(s, k, r) {
        r = ""
        for (k = 1; k <= length(s); k++) r = r ord[substr(s, k, 1)]
        return r
      }
      BEGIN {
        for (k = 1; k < 256; k++) ord[sprintf("%c", k)] = sprintf("%02x", k)
        spec = ENVIRON["PII_ENDIAN_SPEC"]
        target = norm_hex_path(tolower(ENVIRON["PII_TARGET_PATH_HEX"]))
        n = split(spec, lines, "\n")
        out = "both"
        for (i = 1; i <= n; i++) {
          line = lines[i]
          if (line == "") continue
          eq = 0
          for (j = length(line); j >= 1; j--) {
            if (substr(line, j, 1) == "=") { eq = j; break }
          }
          p = substr(line, 1, eq - 1)
          if (substr(p, 1, 4) == "hex:") {
            ph = norm_hex_path(tolower(substr(p, 5)))
          } else {
            while (sub(/^\.\//, "", p)) {}
            ph = str_to_hex(p)
          }
          if (ph == target) out = tolower(substr(line, eq + 1))
        }
        print out
      }
    '); then
      echo "UTF-16 endian lookup failed — abort commit" >&2
      exit 1
    fi
  else
    file_endian=$utf16_endian_global
  fi
  : > "$new_le" && : > "$new_be" && : > "$new_dec" || { echo "UTF-16 decoding failed — abort commit" >&2; exit 1; }
  if ! blob_kind=$(set -o pipefail; git cat-file blob "$new_blob" | od -An -v -tx1 | PII_LE_OUT="$new_le" PII_BE_OUT="$new_be" PII_UTF16_ENDIAN="$file_endian" awk "$decode_utf16"); then
    echo "UTF-16 decoding failed — abort commit" >&2
    exit 1
  fi
  case "$blob_kind" in
    bomless|bomless-nul)
      bomless_count=$((bomless_count + 1))
      if [ "$utf16_endian_scope" = "global" ] && [ "$utf16_endian_global" != "both" ] && [ "$bomless_count" -gt 1 ]; then
        echo "ambiguous PII_SCAN_UTF16_ENDIAN across multiple BOM-less UTF-16 files (specify path=le|be per file or both) — abort commit" >&2
        exit 1
      fi
      ;;
  esac
  case "$blob_kind" in
    binary|bomless-nul)
      if [ "$utf16_endian_scope" = "global" ] && [ "$utf16_endian_global" != "both" ]; then
        : > "$new_le" && : > "$new_be" || { echo "UTF-16 decoding failed — abort commit" >&2; exit 1; }
        if ! (set -o pipefail; git cat-file blob "$new_blob" | od -An -v -tx1 | PII_LE_OUT="$new_le" PII_BE_OUT="$new_be" PII_UTF16_ENDIAN="both" awk "$decode_utf16" > /dev/null); then
          echo "UTF-16 decoding failed — abort commit" >&2
          exit 1
        fi
      fi
      ;;
  esac
  case "$old_blob" in
    *[!0]*)
      if ! old_size=$(git cat-file -s "$old_blob") || ! old_kept=$(set -o pipefail; git cat-file blob "$old_blob" | tr -d '\000' | wc -c); then
        echo "previous blob read failed — abort commit" >&2
        exit 1
      fi
      : > "$old_le" && : > "$old_be" || { echo "previous blob read failed — abort commit" >&2; exit 1; }
      if [ "$((old_size))" -ne "$((old_kept))" ]; then
        if ! (set -o pipefail; git cat-file blob "$old_blob" | od -An -v -tx1 | PII_LE_OUT="$old_le" PII_BE_OUT="$old_be" PII_UTF16_ENDIAN="both" awk "$decode_utf16" > /dev/null); then
          echo "UTF-16 decoding failed — abort commit" >&2
          exit 1
        fi
      else
        if ! (set -o pipefail; git cat-file blob "$old_blob" | tr -d '\r' | tee "$old_le" > "$old_be"); then
          echo "previous blob read failed — abort commit" >&2
          exit 1
        fi
      fi
      for pair in "le" "be"; do
        if [ "$pair" = "le" ]; then
          new_part=$new_le; same_part=$old_le; cross_part=$old_be
        else
          new_part=$new_be; same_part=$old_be; cross_part=$old_le
        fi
        [ -s "$new_part" ] || continue
        for side in "same" "cross"; do
          if [ "$side" = "same" ]; then
            old_part=$same_part; added_part=$added_same
          else
            old_part=$cross_part; added_part=$added_cross
          fi
          diff_rc=0
          git diff --no-index --no-color --no-ext-diff --no-textconv --text -- "$old_part" "$new_part" > "$added_dec" || diff_rc=$?
          if [ "$diff_rc" -gt 1 ]; then
            echo "UTF-16 diff failed — abort commit" >&2
            exit 1
          fi
          if ! awk '/^diff --/{h=1; next} /^@@/{h=0; next} h{next} /^\+/{print substr($0, 2)}' "$added_dec" > "$added_part"; then
            echo "UTF-16 diff extraction failed — abort commit" >&2
            exit 1
          fi
        done
        if ! same_count=$(wc -l < "$added_same") || ! cross_count=$(wc -l < "$added_cross"); then
          echo "UTF-16 diff extraction failed — abort commit" >&2
          exit 1
        fi
        if [ -s "$same_part" ] && [ ! -s "$cross_part" ]; then
          if ! cat "$added_same" >> "$new_dec"; then
            echo "UTF-16 diff extraction failed — abort commit" >&2
            exit 1
          fi
        elif [ -s "$cross_part" ] && [ ! -s "$same_part" ]; then
          if ! cat "$added_cross" >> "$new_dec"; then
            echo "UTF-16 diff extraction failed — abort commit" >&2
            exit 1
          fi
        elif [ "$((cross_count))" -lt "$((same_count))" ]; then
          if ! cat "$added_cross" >> "$new_dec"; then
            echo "UTF-16 diff extraction failed — abort commit" >&2
            exit 1
          fi
        elif [ "$((same_count))" -lt "$((cross_count))" ]; then
          if ! cat "$added_same" >> "$new_dec"; then
            echo "UTF-16 diff extraction failed — abort commit" >&2
            exit 1
          fi
        elif cmp -s "$added_same" "$added_cross"; then
          if ! cat "$added_same" >> "$new_dec"; then
            echo "UTF-16 diff extraction failed — abort commit" >&2
            exit 1
          fi
        else
          if ! cat "$added_same" "$added_cross" >> "$new_dec"; then
            echo "UTF-16 diff extraction failed — abort commit" >&2
            exit 1
          fi
        fi
      done
      ;;
    *)
      # BOM 付きはそのバイト順のみ、BOM なしは既定で両方（PII_SCAN_UTF16_ENDIAN 指定時はその側のみ）が復号済みのため連結する
      if ! cat "$new_le" "$new_be" > "$new_dec"; then
        echo "UTF-16 decoding failed — abort commit" >&2
        exit 1
      fi
      ;;
  esac
  if [ -n "${PII_SCAN_UTF16_OUT:-}" ]; then
    if ! (set -o pipefail; awk '{ gsub(/\015\377/, " "); gsub(/\015d[89a-f][0-9a-f][0-9a-f]/, "\357\277\275"); print }' "$new_dec" | tee -a "$PII_SCAN_UTF16_OUT" | tr '\200-\377' '?' | awk "$norm_vtff"'{ emit_vtff($0) }') >> "$scan_input"; then
      echo "UTF-16 output failed — abort commit" >&2
      exit 1
    fi
  else
    if ! (set -o pipefail; awk '{ gsub(/\015\377/, " "); gsub(/\015d[89a-f][0-9a-f][0-9a-f]/, "\357\277\275"); print }' "$new_dec" | tr '\200-\377' '?' | awk "$norm_vtff"'{ emit_vtff($0) }') >> "$scan_input"; then
      echo "UTF-16 output failed — abort commit" >&2
      exit 1
    fi
  fi
done <<EOF
$blobs
EOF
# grep を if の条件に置き、errexit（set -e）下でも終了ステータスを記録する前にシェルが終了しないようにする
# pipefail で grep の失敗を sed の終了ステータスに隠さず、下の rc 判定へ渡す
# file:// URI は境界の文字クラスを緩めず接頭辞として許可し（https URL のパス部分は対象外のまま）、sed で先頭を単一の / に揃えてプレースホルダー判定へ渡す
# Windows の file:// URI はドライブ文字の前に / が付いた形へ揃うため、プレースホルダー判定でもその形を認める
# 別のパス要素より下にあるユーザーディレクトリ（WSL のドライブマウントや外部ボリューム配下など）も検出する。起点は境界の直後に限り、途中の要素は空にできないため、URL のパス部分と相対パスは対象外のまま
# opt / srv / workspace は Homebrew の共有ディレクトリなどを誤検出しないよう、ルート直下だけを対象にする
# Windows のドライブは C: に限らず、大文字・小文字の全ドライブ文字を検出する。ドライブ文字で始まる一致を消さないよう、sed は境界の 1 文字と file:// だけを外す
# UNC パスも Windows のドライブと同じ規則で検出する（サーバー名と共有名は途中の要素として扱う）
# 空白を含むパス要素も検出する。空白は要素の内側だけに許可し、2 語目以降は ":" を含められない（同じ行の別のドライブや URL スキームまで 1 要素にしないため）。区切り文字が続かない語は末尾の文章とみなして取り込まない
seg='[^/[:space:]"'\''`<>]+( +[^/:[:space:]"'\''`<>]+)*'
win='[^\\[:space:]"'\''`<>]+( +[^\\:[:space:]"'\''`<>]+)*'
word='[^/\\:[:space:]"'\''`<>]+'
# file:// URI 内のパーセントエンコードされた保護ディレクトリ名（先頭文字を含む）も検出する
usr='(U|%55)(s|%73)(e|%65)(r|%72)(s|%73)'
hm='(h|%68)(o|%[6][fF])(m|%[6][dD])(e|%65)'
# %2F・%5C でエンコードされた区切り文字は抽出前に復号する（URL のパス部分は境界の判定により対象外のまま）
if paths=$(set -o pipefail; sed -E -e 's#%2[fF]#/#g' -e 's#%5[cC]#\\#g' < "$scan_input" | grep -oE '((^|[^A-Za-z0-9._~/-])(file://(localhost)?)?/(('"$seg"'/)*('"$usr"'|'"$hm"')|op[t]|sr[v]|workspac[e])/|[A-Za-z]:\\('"$win"'\\)*[Uu][Ss][Ee][Rr][Ss]\\|\\\\[^\\[:space:]]+\\('"$win"'\\)*[Uu][Ss][Ee][Rr][Ss]\\)[^[:space:]"'\''`]*( +('"$word"' +)*'"$word"'[/\\][^[:space:]"'\''`]*)*' | sed -E -e 's#^[^/A-Za-z]*##' -e 's#^file://(localhost)?##'); then
  rc=0
else
  rc=$?
fi
if [ "$rc" -gt 1 ]; then
  echo "grep failed (exit $rc) — abort commit" >&2
  exit 1
fi
if [ "$rc" -eq 0 ]; then
  # %XX は 1 回だけ復号し、".."・保護ディレクトリ・プレースホルダーの判定をすべて復号後の値で行う（検出時は元の表記を表示する）
  # 16 進数の変換は macOS awk / mawk でも動くよう index() で行い、制御文字と非 ASCII は復号しない
  # プレースホルダーとして除外するのは、保護ディレクトリがパス全体で 1 つだけで、その直下が johndoe のものに限る（途中の要素に別のユーザーディレクトリがあれば除外しない。opt / srv / workspace はルート直下の要素がユーザー名の場合があるため、配下のプレースホルダーも除外しない）
  if ! hits=$(printf '%s\n' "$paths" | awk '
         function decode(s, out, h, c) {
           out = ""
           while (match(s, /%[0-9A-Fa-f][0-9A-Fa-f]/)) {
             h = tolower(substr(s, RSTART + 1, 2))
             c = (index("0123456789abcdef", substr(h, 1, 1)) - 1) * 16 + index("0123456789abcdef", substr(h, 2, 1)) - 1
             out = out substr(s, 1, RSTART - 1) (c >= 32 && c < 127 ? sprintf("%c", c) : substr(s, RSTART, 3))
             s = substr(s, RSTART + RLENGTH)
           }
           return out s
         }
         {
           d = decode($0); gsub(/\\/, "/", d); n = split(d, part, "/"); count = 0; first = 0
           if (d ~ /^\/(op[t]|sr[v]|workspac[e])\//) { print; next }
           for (i = 1; i <= n; i++) {
             if (part[i] == "..") { print; next }
             if (tolower(part[i]) ~ /^(user[s]|hom[e])$/) { count++; if (first == 0) first = i }
           }
           if (count != 1 || part[first + 1] != "johndoe") print
         }
         '); then
    echo "placeholder filter failed — abort commit" >&2
    exit 1
  fi
  if [ -n "$hits" ]; then
    printf '%s\n' "$hits"
    echo "PII detected — abort commit" >&2
    exit 1
  fi
fi
echo "PII check passed"
)
# <<< pii-scan
```

検出された場合は該当箇所を相対パスへ書き換えるか削除し、クリーンであることを再確認したうえでコミットする。

## 必須ワークフロー

### ステップ 1: Red（テストの作成と失敗）

作業種別に応じて以下を選択する:

- **HTML 移行の場合**: 移行着手前に元 HTML の全構成要素（全見出し、全 TOC リンク、全 Mermaid 図解、全表、全コードブロック、全コールアウト、全参考文献）の棚卸しインベントリを作成する。そして、これらの構成要素がすべて正しくレンダリングされていることを 1 対 1 でアサーションする網羅的テストファイルを `tests/` 下に作成する（抜け漏れゼロの担保）。アサーションは件数の下限確認ではなく、出現順の固定配列との 1 対 1 照合とし、欠落と余剰の両方を検出できる形にする。
- **新機能の場合**: 元 HTML を前提にしない。実装しようとしている振る舞い（入力・操作に対する期待出力、DOM 構造、アクセシビリティ属性の遷移など）を記述した失敗テストを先に作成する。既存 HTML のインベントリ照合は行わない。
- **バグ修正の場合**: 現在の不具合を再現する失敗テストを追加する。テストがパスしてしまう場合は再現条件を見直す。
- **機能改善の場合**: 期待する新しい振る舞いを記述した失敗テストを追加する。
- **リファクタリングのみの場合**: 既存テストをそのまま実行してすべてパスすることを確認する。新規テストの作成は不要。

- **実行**: `bun test`で失敗（またはコンパイルエラー）を確認する（リファクタリングはパスを確認）。
- **コミット前必須検証**: 「全コミット共通の必須検証」の PII スキャンを実行する。
- **コミット（新機能・バグ修正・機能改善時）**: `test(<scope>): add failing spec for <feature-or-bug-id>`

### ステップ 2: Green（最小実装と成功）

- テストをパスさせるための最小限のコードを `app/` または `components/` 等に実装。
- **実行**: `bun test`でパスを確認。
- **コミット前必須検証**: 「全コミット共通の必須検証」の PII スキャンを実行する。
- **コミット**: `feat(<scope>): <feature implementation summary>`

### ステップ 3: Refactor（リファクタリング・最適化）

- コードの重複削除、読みやすさの向上、リンターエラーの修正。
- **重要（サンドボックス環境のビルド制約）**: Antigravityのサンドボックス環境においては、ビルドのバックグラウンド実行が正常にハンドリングされずローカルメモリを過度に圧迫しクラッシュを引き起こす問題があるため、AIエージェントは自律的・自動的に本番ビルドコマンド（`bun run build` 等）を実行してはならない。検証はテストおよび `bun run lint`で行い、本番ビルドの確認はユーザーへ依頼すること。
- **コミット前必須検証 (PII スキャン)**: 「全コミット共通の必須検証」を実行し、パスすることを確認する。
- **コミット**: `refactor(<scope>): <clean up or optimization>`

### ステップ 4: Docs Sync（進捗同期）

- 作業対象が HTML → Next.js ページ移行タスク（`app/` 下のページ新規作成・移行）の場合のみ `docs/MIGRATION_PROGRESS.md` を更新する。判定基準：
  - HTMLコンテンツをReactコンポーネントへ変換
  - 既存ページのルーティング・ビジネスロジックをNext.js構成に合わせて変更
  - 移行に伴うスタイル調整やアセットパス修正
  - 新規 page.tsx 作成に伴う既存 page の削除/置換
  など、`app/**/page.tsx` の新規作成または明確な移行に伴う編集が含まれる場合に適用。バグ修正・スタイル微調整・ユーティリティの独立変更などは除外。
- **コミット前必須検証**: 「全コミット共通の必須検証」の PII スキャンを実行する。
- **コミット（移行タスク時のみ）**: `chore(docs): update docs/MIGRATION_PROGRESS.md — <page/feature name>`

## 除外事項

- 既存ファイルの誤字修正や、コードロジックに影響しないコメントの微修正のみ。
- ただし、ロジックに変更が生じた場合は、必ず既存のテストを更新または新しいテストを追加すること。

## 違反時の対応

万が一、このルールに違反（手順のスキップや一括コミットなど）したことに気づいた場合は、以下の手順を徹底すること：

1. **即座に報告**: ユーザーに対して、どの手順をスキップしたか、どのコミットが不適切であったかを直ちに報告する。
2. **勝手な修復の禁止**: ユーザーの承認を得る前に `git reset` や修正コミットを自律的に実行してはならない。
3. **リカバリ案の提示**: 正しい状態に戻すための手順（例：直近のコミットの取り消しと再実行）を提案し、承認を得てから実行する。
