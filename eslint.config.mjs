import tsConfig from 'eslint-config-next/typescript';

// eslint-config-next のフル設定（react/import プラグイン）は ESLint v10 と非互換のため
// TypeScript ルールのみ有効化する
// 既定の除外は .next だけなので、全画面ビルドの出力先（next.config.ts）も除外する
export default [...tsConfig, { ignores: ['.next-all/**'] }];
