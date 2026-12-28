# 16 型人格测试 / 性格倾向测试

一个可直接部署的 MBTI 风格（**非官方**）测试网站。纯静态实现，答题与计分全部在浏览器本地完成，可免费托管在 GitHub Pages。

> ⚠️ **非官方 MBTI，仅供娱乐与自我探索参考。** MBTI 是 The Myers-Briggs Company 的注册商标；本站题目均为原创编写，未使用官方量表内容，也不代表官方测评结果。

## 功能

- **专业版**：143 题（完整题库），约 30–45 分钟。
- **专业基础版**：92 题，约 15–25 分钟。
- **快速版**：46 题，约 8–12 分钟。
- 完成后计算 16 型人格结果，并展示对应类型的**特征词条**（关键词标签）。
- 支持保存每位测试者的**逐题作答**（需配置 Supabase，见下文），站长可在后台查看与导出。
- 每条作答附带**匿名访客 ID**，用于区分不同答题者（不收集姓名等个人信息）。
- 结果可用链接分享，也可一键复制文字摘要。

## 文件结构

```
mbti-16type-site/
├── index.html           # 页面骨架
├── styles.css           # 简约样式
├── config.js            # 站点配置（站名、题量、Supabase 等）
├── data.js              # 题目库 + 16 型词条
├── app.js               # 答题 / 计分 / 结果 / 保存逻辑
├── supabase/
│   └── schema.sql       # 结果保存表（建表 SQL）
├── .nojekyll            # 让 GitHub Pages 原样托管
└── README.md
```

## 一、本地预览

直接双击 `index.html` 即可在浏览器打开（答题与计分无需服务器）。复制结果、云端保存等功能在本地 `file://` 下可能受限，建议用任意静态服务器预览，例如：

```bash
npx serve .
# 或
python -m http.server 8000
```

## 二、部署到 GitHub Pages

1. 在 GitHub 新建一个**公开（Public）**仓库（免费账号的 Pages 仅支持公开仓库）。
2. 在项目目录执行：

```bash
git init
git add .
git commit -m "init: 16 型人格测试"
git branch -M main
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

3. 打开仓库 **Settings → Pages**，Source 选择 **Deploy from a branch**，Branch 选 `main` / `/(root)`，点击 **Save**。
4. 稍等片刻，访问 `https://<你的用户名>.github.io/<仓库名>/` 即可。

> GitHub Pages 在国内访问可能较慢或不稳定，可参考下文的「自定义域名 / Cloudflare」改善。

## 三、启用结果保存（查看每位测试者的作答）

需求：保存答题完成者对于**每道题目的选择**，方便你在后台查看。用 Supabase（免费、境外、免备案）即可：

1. 注册并登录 [supabase.com](https://supabase.com/)，新建一个项目（免费档即可）。
2. 打开项目的 **SQL Editor**，把 `supabase/schema.sql` 的内容整体粘贴并 **Run**。
3. 进入 **Settings → API**，复制 **Project URL** 和 **anon / public key**。
4. 打开 `config.js`，填入：

```js
supabaseUrl: "https://xxxx.supabase.co",
supabaseAnonKey: "eyJhbGciOi...",
```

5. 重新 `git add . && git commit && git push`（或重新构建部署）。此后测试者完成后，作答会自动写入 `responses` 表。

**如何查看作答：**

- 进入 Supabase 后台 **Table Editor → responses**，即可看到每条记录；展开 `answers` 字段可查看逐题作答（题号、维度、所选选项）。
- 也可以用 SQL 平铺后导出 CSV：

```sql
select
  r.created_at,
  r.visitor_id as 访客ID,
  r.result_type,
  r.version,
  r.total,
  (a->>'i')::int as 题号,
  a->>'dim'  as 维度,
  a->>'choice' as 选项,
  a->>'selected' as 所选内容
from responses r, jsonb_array_elements(r.answers) as a
order by r.created_at desc, 题号;
```

**如何区分不同答题者（方案 A）：** 每条记录带一个 `visitor_id`（匿名访客 ID，存于答题者浏览器）。同一台设备/浏览器的多次作答共享同一个 ID，不同设备得到不同 ID。可用下面 SQL 按访客汇总：

```sql
select visitor_id, version, result_type, count(*) as 完成次数, max(created_at) as 最近时间
from responses
group by visitor_id, version, result_type
order by 最近时间 desc;
```

> 注意：`visitor_id` 存在浏览器 localStorage，清除浏览器数据后会变；同一台设备多人共用时也无法区分。它只是匿名设备标识，不是真实姓名。
>
> 已建过表的老项目：在 Supabase SQL Editor 执行这一句即可补上字段，无需重建表：
> `alter table responses add column if not exists visitor_id text not null default '';`

数据安全：表中启用了行级安全（RLS），匿名访客只能“写入”、不能“读取”他人数据；只有你（项目所有者）能在后台查看全部记录。

## 四、自定义域名 / Cloudflare（可选，改善国内访问）

- 购买一个域名（国内注册商购买需实名，但解析到境外服务器**不需要 ICP 备案**）。
- 在 GitHub 仓库 **Settings → Pages → Custom domain** 填写域名，并在域名商处添加解析：
  - 根域名：`A` 记录 → `185.199.108.153` / `185.199.109.153` / `185.199.110.153` / `185.199.111.153`
  - `www`：`CNAME` → `<你的用户名>.github.io`
- 勾选 **Enforce HTTPS**。
- 也可把域名 DNS 托管到 Cloudflare，用其 CDN 加速；或同时把站点部署一份到 **Cloudflare Pages**（连 GitHub 自动构建、免费无限带宽）作为备用入口。

## 五、备案与合规说明

- 本站托管在境外（GitHub Pages / Supabase），原则上**无需 ICP 备案**。备案只针对“服务器/CDN 位于中国大陆境内”的网站。
- 若日后接入**中国大陆境内 CDN、服务器**，或做成**小程序 / App**，则**必须备案**。
- 本站不收集姓名、手机号等个人信息，只保存题目选择与结果类型；但仍请遵守《个人信息保护法》并保留一份隐私说明。

## 六、自定义修改

- **改题目**：编辑 `data.js` 中的 `QUESTIONS`。每题 `{ dim, text, a, b }`，`a` 对应该维度第一个字母（E/S/T/J），`b` 对应第二个（I/N/F/P）。
- **改词条**：编辑 `data.js` 中的 `TYPES`，每个类型有 `name`、`desc` 和 `keywords`（特征词条）。
- **改各版本题量**：编辑 `config.js` 的 `versions`，每个版本的 `perDim` 指定四维各抽几题（相加即总题量）。
- **改站名 / 免责声明**：编辑 `config.js` 的 `siteName` / `subtitle` / `disclaimer`。
