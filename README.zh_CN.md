<div align="center">

<img src="web/public/deepcloud-logo.jpg" width="200" alt="DeepCloud">

# API 分发站

### 深度云创科技（DeepCloud）的统一模型 API 网关

API 分发站由深度云创科技（DeepCloud）维护。在一个控制台里完成模型接入、额度充值、订阅套餐和 API 令牌管理，再把令牌用到 Agent Link、DeepLab 智能体或其他兼容客户端。

[![Website](https://img.shields.io/badge/website-api.meding.site-111111)](https://api.meding.site) [![Docker](https://img.shields.io/badge/Docker-crazymsn%2Fapi%3Aalex-2496ED?logo=docker&logoColor=white)](https://hub.docker.com/r/crazymsn/api/tags) [![License](https://img.shields.io/badge/license-AGPLv3-111111)](LICENSE)

**[打开 API 分发站](https://api.meding.site)** &nbsp;·&nbsp; **[Agent Link](https://github.com/crazymsn/Agent-Link)** &nbsp;·&nbsp; **[DeepLab 智能体](https://deeplab.meding.site)**

</div>

## 核心能力

- **统一模型入口**：兼容 OpenAI Chat、OpenAI Responses、Anthropic Messages 和 Gemini 等常见接口。客户端只需要更换 Base URL 和令牌。
- **额度充值**：美元额度在上，人民币支付金额在下。例如获得 20 美元额度，支付 75 元。
- **订阅套餐**：套餐额度和售价可以分开配置，展示方式与额度充值一致。例如获得 50 美元额度，支付 100 元。
- **令牌管理**：按可用模型发放 API 令牌，在控制台中复制或删除。
- **用量与路由**：记录请求用量，并按渠道优先级、权重和重试策略转发到上游模型。

## 开始使用

1. 打开 [https://api.meding.site](https://api.meding.site) 注册并登录。
2. 在钱包中完成额度充值，或购买订阅套餐。
3. 创建 API 令牌。
4. 在客户端中填写：

```text
Base URL: https://api.meding.site/v1
API Key:  你创建的令牌
```

Agent Link 已内置 **API 分发站**。打开 [Agent Link](https://link.meding.site) 的提供商页面，填入令牌后即可获取站点提供的模型。DeepLab 智能体从 [https://deeplab.meding.site](https://deeplab.meding.site) 进入。

## 自托管

公开服务的镜像标签是 `crazymsn/api:alex`。

```sh
docker pull crazymsn/api:alex

mkdir -p data
docker run --name api-deepcloud -d --restart unless-stopped \
  -p 127.0.0.1:3000:3000 \
  -e TZ=Asia/Shanghai \
  -v "$(pwd)/data:/data" \
  crazymsn/api:alex
```

首次打开 [http://localhost:3000](http://localhost:3000)，按安装向导创建管理员账号。`data` 目录会保留 SQLite 数据。

确认本机镜像：

```sh
docker image inspect crazymsn/api:alex --format "{{json .RepoDigests}}"
```

## 联系我们

<img src="docs/images/contact-qr.png" width="220" alt="深度云创科技联系二维码">

如需产品支持、接入协助或商务合作，请扫描二维码联系深度云创科技（DeepCloud）。

请勿把 API 令牌提交到 Git 仓库、截图、日志或 Issue。

## 许可证

API 分发站 / DeepCloud 基于 [New API](https://github.com/QuantumNous/new-api) 修改，并以 [GNU AGPLv3](LICENSE) 发布。前端设计与开发署名为 New API 贡献者。修改说明见 [NOTICE](NOTICE)。
