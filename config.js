// ============================================================
// 站点配置 —— 部署前按需修改本文件
// ============================================================
window.APP_CONFIG = {
  // 站名与说明
  siteName: "16 型人格测试",
  subtitle: "性格倾向测试",
  disclaimer: "非官方 MBTI，仅供娱乐与自我探索参考",

  // 娱乐版：每个维度抽取的题目数。
  // 默认 2（共 8 题，约 1 分钟）；改成 1 即共 4 题的极致最少版。
  quickPerDimension: 2,

  // ------------------------------------------------------------
  // 结果保存（用于让你在后台查看每位测试者的逐题作答）
  // 先在 Supabase 中执行 supabase/schema.sql 建表，
  // 再把下面两项填上即可启用；留空则仅在答题者浏览器本地保存，不上传。
  // ------------------------------------------------------------
  supabaseUrl: "https://nqvnkdjfqrydtfemwdry.supabase.co",
  supabaseAnonKey: "sb_publishable_TqrUBFrcDMqBjQ30lRTs0g_ZpdPvfOv",
  supabaseTable: "responses",
};
