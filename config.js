// ============================================================
// 站点配置 —— 部署前按需修改本文件
// ============================================================
window.APP_CONFIG = {
  // 站名与说明
  siteName: "16 型人格测试",
  subtitle: "性格倾向测试",
  disclaimer: "非官方 MBTI，仅供娱乐与自我探索参考",

  // 三种版本：每个维度抽取的题目数（四维相加即该版本总题量）。
  // pro 取题库全部；basic / quick 取各维度前 N 题。
  versions: {
    pro:   { label: "专业版",     perDim: { EI: 36, SN: 36, TF: 36, JP: 35 } }, // 143 题
    basic: { label: "专业基础版", perDim: { EI: 23, SN: 23, TF: 23, JP: 23 } }, // 92 题
    quick: { label: "快速版",     perDim: { EI: 12, SN: 12, TF: 11, JP: 11 } }, // 46 题
  },

  // ------------------------------------------------------------
  // 结果保存（用于让你在后台查看每位测试者的逐题作答）
  // 先在 Supabase 中执行 supabase/schema.sql 建表，
  // 再把下面两项填上即可启用；留空则仅在答题者浏览器本地保存，不上传。
  // ------------------------------------------------------------
  supabaseUrl: "https://nqvnkdjfqrydtfemwdry.supabase.co",
  supabaseAnonKey: "sb_publishable_TqrUBFrcDMqBjQ30lRTs0g_ZpdPvfOv",
  supabaseTable: "responses",
};
