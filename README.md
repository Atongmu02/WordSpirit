# WordSpirit（词灵）

一款本地运行、浏览器访问的 AI 教练背单词应用：**卡片流承担高频记忆循环，AI 教练负责例句、记忆技巧和全程陪伴，阶段验收测试把“学了多少”变成“真正掌握了多少”。**

## 核心特性

- **双轨独立推进**：`不带拼写（认义）` 与 `带拼写（主动产出）` 共享词条池，但 FSRS 记忆状态、复习队列、阶段测试与解锁完全独立。
- **FSRS 间隔重复调度**（`ts-fsrs`，目标保持率 0.9）：以用户自身答题耗时中位数动态校准 `Easy / Good / Hard / Again`，首次独立作答决定评分，提示或纠错重试不重复记功。
- **先给线索、差一字定位**：答错不直接揭晓答案（认义线索自动屏蔽中文释义防剧透）；拼写轨道提供 3 级阶梯提示（慢速读音 → 首字母 → 音节拆分），并精准识别 4 类“差一个字母”拼写错误。
- **阶段验收测试（70/30）**：每阶段 30 词全部引入后开放，20 题（本阶段 14 题 + 往期复习 6 题），不限时、友善监考无提示；通过线为本阶段 ≥12/14 且复习 ≥4/6，通过即解锁下一阶段及更难材料带，未通过生成精准错词清单并支持针对复习后立即重考。
- **教练 Agent「林屿」**：0ms 本地即时差异化反馈（不阻塞卡片流）+ 异步 OpenAI 兼容模型故事化结算（离线/无 Key 自动降级本地故事模板）+ 三层记忆 + 零打卡/零断签羞辱。
- **预生成内容包流水线**：内置 2 个场景（`原版阅读`、`学术备考`）× 2 阶段 × 30 词 = 120 词，程序化抽取开放语料真实出处原句、自动质检、SHA-256 校验和；支持浏览器内直接上传导入 `pack.json` 升级内容包且不丢进度。
- **数据完全本地**：本地单文件 SQLite 数据库（`data/wordspirit.sqlite`），API Key 使用本地 AES-256-GCM 加密保存在 `data/`（或通过 `OPENAI_API_KEY` 环境变量注入）。

## 技术栈

- **前端**：React 19 + Vite 6 + TypeScript + CSS Variables
- **后端**：轻量 Node HTTP 服务（[server/index.ts](server/index.ts)），无重型桌面壳，后续可平滑扩展或替换为 FastAPI Agent 服务
- **核心引擎**：TypeScript + `ts-fsrs` + `sql.js`（本地 SQLite）
- **内容流水线**：`tsx` + Windows SAPI 离线语音合成（可选，未生成离线音频时自动使用浏览器 Web Speech API）
- **测试**：Vitest

## 目录结构

```text
├── server/          # 本地 HTTP 服务与加密凭据存储
├── src/
│   ├── core/        # SQLite、FSRS、会话引擎、阶段测试、内容包、教练 Agent
│   └── renderer/    # React 界面与单通道音频播放器
├── pipeline/        # 词库语料与内容包构建/质检流水线
├── packs/           # 生成的内容包（pack.json / manifest.json，音频可本地按需生成）
└── tests/           # 核心引擎验收测试
```

## 快速开始

```bash
# 1. 安装依赖
npm install

# 2. 启动开发模式（后端 :3001 + 前端 :5173，浏览器打开 http://localhost:5173）
npm run dev

# 3. （可选，Windows）本地批量合成离线 WAV 发音文件
npm run build:pipeline

# 4. 运行核心引擎验收测试与类型检查
npm test
npm run typecheck

# 5. 生产构建并单进程运行（访问 http://localhost:3001）
npm run build
npm start
```
