# 英语单词板块工作流（已停用）

以下仅保留历史说明。词库 JSON 和相关 pnpm 命令已移除，旧入口跳转到[魔方空间](./CUBE_WORKFLOW.md)。

## 本地端：从 PDF 生成 JSON

脚本会提取每条记录的 PDF 页码、页内编号、单词、音标和中文释义，并自动处理当前词表中的重复文本层与英文断词。每次导入都会按上传时间建立独立批次，追加到现有 JSON 中。

```powershell
python -m pip install pypdf
pnpm extract:vocabulary -- "D:/path/to/奶酪单词-中英词表.pdf"
```

默认输出到 `src/data/vocabulary.json`。脚本会校验当前 3 页分别包含 40、40、29 条有效记录；编号缺失、单词异常或释义为空时会直接失败，不写入“看似成功”的数据。

- 新文件会追加为新批次，批次 ID 由上传时间和文件摘要共同生成。
- 同一个 PDF 再次提取时会更新原批次，不会重复添加。
- 每条记录的 ID 包含批次 ID，因此不同批次都从编号 1 开始也不会冲突。
- 默认使用执行脚本时的本地时间；补录历史词表时可传入明确时间：

```powershell
pnpm extract:vocabulary -- "D:/path/to/old-list.pdf" --uploaded-at "2026-08-01T20:30:00+08:00"
```

如果后续 PDF 的每页条目数变化，可以显式指定：

```powershell
pnpm extract:vocabulary -- "D:/path/to/new-list.pdf" --expected-page-counts 40,40,35
```

生成后运行数据测试：

```powershell
pnpm test:vocabulary
```

## 词汇关系：生成词族、同根词和同义词

单词详情使用独立的 `src/data/vocabulary-relations.json`，不会污染 PDF 原始释义。首次生成时需要联网；之后原始响应会缓存在被 Git 忽略的 `cache/vocabulary/` 中：

```powershell
pnpm enrich:vocabulary
```

- Open English WordNet 2025 提供按义项分组的同义词与英文义项说明（CC BY 4.0）。
- Kaikki / Wiktextract 提供词源、词形变化、派生词和相关词（CC BY-SA 4.0 / GFDL）。
- “同根词”只连接当前词库中共享明确词源根标记的单词，不使用前缀拼写猜测。
- 关系词若已在当前词库中，详情页会显示“词库内”，点击后可继续打开对应单词详情。
- 若只想用已有缓存重新生成，可运行 `pnpm enrich:vocabulary -- --offline`。
- 新增或更新 PDF 后需要重新运行 `pnpm enrich:vocabulary`；`pnpm test:vocabulary` 会检查关系数据是否覆盖新增词以及重复词条的全部 ID。
- 重复拼写不会被删除：清单会显示全部记录并标记出现次数，搜索会查出全部记录；抽词复习则会按忽略大小写后的拼写去重，避免同一轮重复抽到。

## 日历热度图与抽词复习统计

- 日历文章列表下方展示当前自然月的词汇活动热度。
- 上传量来自 `vocabulary.json` 的批次数据，会随 Git 部署同步到所有浏览器。
- 每次点击“开始抽取”或“换一组”时，按实际抽到的单词数记录一轮复习；只进入复习页面不会计数。
- 复习量保存在当前浏览器的 `localStorage`：`english-vocabulary-review-activity:v1`，不会随 Git 或其他浏览器同步。
- 热度颜色按当天“上传单词数 + 抽背词次”计算；日期提示会分别显示上传词表和抽背轮次。

## 网页端：展示与跟进

- 页面地址：`/english/`
- 数据来源：`src/data/vocabulary.json`
- 单词清单按上传时间从新到旧分组，显示每批来源文件与条目数。
- 支持按上传批次、单词或中文释义、PDF 页码和掌握等级筛选。
- 每个不同拼写的单词共享一份 0–10 掌握度：0–3 为“不太熟悉”，4–8 为“熟悉”，9–10 为“掌握”。清单与详情页仅展示结果，不能直接修改。
- “抽词复习”会按掌握度和最后复习时间进行加权无放回抽取：掌握度越低、距上次复习越久，抽中优先级越高；更换筛选条件会结束当前轮次。
- 揭晓释义后必须选择“忘记单词意思”（−1）、“记得部分意思”（+1）或“完全熟悉”（+3）；每个单词每轮只能反馈一次，并记录最后复习时间。
- 掌握度保存在浏览器 `localStorage` 的 `english-vocabulary-progress:v2` 中，不会上传到服务器；旧版 `v1` 状态会自动迁移为 0、5、9 点。
- 原 PDF 中以省略号结尾的释义会显示“原表已省略”标记，方便后续决定是否接入词典补全。

## 抽词复习操作锁

在本地 `.env` 与部署平台环境变量中设置复习密码：

```dotenv
VOCABULARY_REVIEW_PASSWORD=请替换为足够长的密码
```

GitHub Pages 部署不会上传本地 `.env`。请进入仓库的 **Settings → Secrets and variables → Actions → New repository secret**，创建名为 `VOCABULARY_REVIEW_PASSWORD` 的 Repository secret，然后重新运行部署工作流。`.github/workflows/deploy.yml` 会将该 Secret 注入 Astro 构建；如果未配置，部署会直接失败，避免意外发布未上锁版本。

- 重新构建后，“抽词复习”会要求先输入密码；单词清单仍可正常浏览。
- 密码只在构建时用于生成 AES-256-GCM 校验令牌，不会以明文注入网页；解锁状态仅保留在当前标签页会话，关闭标签页后需要重新输入。
- 更换密码后重新部署，旧会话会自动失效。
- 这是静态网页端的误操作防护，适合共用设备场景；它不能阻止会使用开发者工具的人直接修改自己浏览器中的 `localStorage`。若需要防恶意篡改与多设备同步，必须接入账号、后端鉴权和服务端数据库。
