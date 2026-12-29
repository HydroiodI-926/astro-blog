# 魔方公式库与图文教程收录规范

从「My → 魔方空间」进入 `/cube/`。下列规则只用于 `src/content/cube/`，普通文章仍放在 `src/content/posts/`。列表直接使用静态卡片上的索引字段在本地筛选。

## 1. 选择收录方式

- **公式**用 YAML。每个魔方局面对应一个文件，同一局面的不同解法放在同一个列表里。
- **教程**用 Markdown。每篇教程单独建目录，正文和配图一起维护。
- **图片**使用相对于当前文件的路径。在 Obsidian 中使用标准 Markdown 图片语法，方便 Astro 解析。

建议从项目根目录按以下结构组织文件。公式集目录用小写英文，教程目录可用中文。

```text
src/content/cube/
├── algorithms/
│   └── 3x3/
│       └── pll/
│           ├── t-perm.yaml
│           └── images/
│               └── t-perm.svg
└── tutorials/
    └── F2L基础入门/
        ├── index.md
        ├── step-01.webp
        └── step-02.webp
```

## 2. 收录公式

将以下内容保存为 `algorithms/3x3/pll/t-perm.yaml`。如果还没准备好示意图，先省略 `image` 行。

```yaml
id: 3x3-pll-t
name: T-perm
cube: 3x3
method: CFOP
category: PLL
published: 2026-08-20
image: ./images/t-perm.svg
algorithms:
  - formula: "R U R' U' R' F R2 U' R' U' R U R' F'"
    recommended: true
    note: 常用标准手法
recognition: |
  顶层有一对相邻角块互换，同时有一对相对的棱块互换。
tips: |
  先分段练习，再尝试连贯完成。
tags: [常用, 两角两棱]
```

| 字段 | 必填 | 录入规则 |
| --- | --- | --- |
| `id` | 是 | 全库唯一，建议使用阶数、公式集和局面编号组成的小写短名。发布后保持不变，避免教程引用失效 |
| `name` | 是 | 页面显示名称，如 T-perm、OLL 21 |
| `cube` | 是 | 使用小写字母 x，如 2x2、3x3、4x4 |
| `method` / `category` | 是 | 分别填写解法和公式集，如 CFOP 和 PLL。相同分类保持大小写一致 |
| `published` | 是 | 首次发布日期，使用 YYYY-MM-DD |
| `algorithms` | 是 | 至少一项，每项都要有非空的 `formula` |
| `image` | 否 | 局面示意图的相对路径 |
| `recognition` / `tips` | 否 | 分别记录识别特征与操作心得，建议注明观察方向和持方方式 |
| `tags` | 否 | 用于搜索和筛选的关键词列表 |

公式用英文双引号包裹，动作之间用空格分隔。逆转用英文半角单引号，如 `R'`，半转写作 `R2`。手法说明写入 `note`，方便后续单独解析动作。

增加备选解法时，在 `algorithms` 下追加同级列表项。每个局面最多标记一个 `recommended: true`。没有标记时默认展示第一项。

## 3. 收录图文教程

将以下内容保存为 `tutorials/F2L基础入门/index.md`，配图放在同一目录。

```markdown
---
title: F2L 基础入门
cube: 3x3
method: CFOP
category: F2L
difficulty: beginner
published: 2026-08-20
cover: ./step-01.webp
tags: [F2L, 入门]
---

F2L 的目标是把对应的角块和棱块一起放入前两层的目标槽位。

## 第一步：找到配对块

![白红蓝角块与红蓝棱块的位置](./step-01.webp)

以白色为底，找到白红蓝角块，再找到红蓝棱块。

## 第二步：确认目标槽位

![红色和蓝色中心块之间的目标槽位](./step-02.webp)

观察红色和蓝色中心块，确认这一对块最终应进入的位置。
```

教程必填 `title`、`cube`、`method`、`category` 和 `published`。其余字段可省略。难度 `difficulty` 统一使用 `beginner`（入门）、`intermediate`（进阶）或 `advanced`（高级）。

正文按步骤组织，每步说明起始状态、操作和完成标志。图片替代文字应描述图中的关键位置或变化。

### 后续功能：在教程中引用公式

计划支持按稳定 ID 插入公式卡片。以下语法尚未实现，当前准备教程时可先用普通文字标注公式名称和 ID。

```markdown
::cube{algorithm="3x3-pll-t"}
```

引用功能上线后，修改公式文件即可在下次构建时同步更新引用它的教程。

## 4. 图片与容量管理

- 局面图优先使用 SVG。实拍和教程截图优先使用 WebP，建议每张约 100–200 KB，以能辨认色块、箭头和手指位置为准。
- 同一张图可以同时用于封面和正文。避免将原图和压缩版分别放进多个发布目录。
- 文件名大小写必须与引用一致。路径统一使用正斜杠，避免本地绝对路径和 Obsidian 专用的双中括号语法。
- 长视频使用外部视频链接。引用他人图片或教程时，确认使用许可并标注来源。

按 1000 张 150 KB 的教程图估算，图片约占 150 MB。发布前以整个站点的 `dist/` 体积为准，预留构建生成的图片变体和页面空间。[GitHub Pages 官方限制](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)规定发布站点最大为 1 GB，月流量软限制为 100 GB。

## 5. 发布与更新约定

在 Obsidian 或 VS Code 中编辑内容，将正文和配图一并提交并推送到博客仓库。GitHub Actions 构建静态页面并发布到 GitHub Pages。日常录入无需在线上传接口、数据库或浏览器端 GitHub 令牌。

详情页沿用博客的 Git 日期计算逻辑。魔方内容不计入普通文章热力图。

- 首次提交只计发布，日期取 `published`。示例日期需替换为实际发布日期。
- 后续修改 YAML 或 Markdown 并提交后，取最近一次修改提交的北京时间，无需手写 `updated`。
- 没有更新记录时，最后修改日期回退到发布日期，不重复计数。仅替换图片默认不计为正文更新。

## 6. 开发与验收清单

第一阶段先实现静态收录和展示。

- [ ] 在 Astro 中注册公式和教程内容集合，构建时检查必填字段、重复 ID、空公式、多个推荐项和失效图片路径。错误信息指向具体文件。
- [ ] 生成公式卡片、详情页及教程页。支持按名称、阶数、解法、公式集和标签检索。
- [ ] 生成轻量搜索索引，列表按需加载缩略图，详情页再加载大图。
- [ ] 接入 Git 更新日期，并验证新建、修改和缺少历史记录时的显示。
- [ ] 使用上述两个样例验证静态构建、图片路径和移动端阅读效果。

第二阶段再加入公式引用、根据逆公式生成局面图、色块高亮和逐步播放。需要频繁录入时，可增加本地表单工具，输出相同的 YAML 和 Markdown 文件。
