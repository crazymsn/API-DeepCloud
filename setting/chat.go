package setting

import "github.com/QuantumNous/new-api/common"

const (
	deepLabAgentName = "DeepLab 智能体"
	deepLabAgentURL  = "https://deeplab.meding.site"
)

var Chats = []map[string]string{
	//{
	//	"ChatGPT Next Web 官方示例": "https://app.nextchat.dev/#/?settings={\"key\":\"{key}\",\"url\":\"{address}\"}",
	//},
	{
		deepLabAgentName: deepLabAgentURL,
	},
	{
		"AionUI": "aionui://provider/add?v=1&data={aionuiConfig}",
	},
	{
		"流畅阅读": "fluentread",
	},
	{
		"Agent Link": "https://link.meding.site",
	},
	{
		"DeepChat": "deepchat://provider/install?v=1&data={deepchatConfig}",
	},
	{
		"AQBot": "aqbot://providers?{aqbotConfig}",
	},
	{
		"Lobe Chat 官方示例": "https://chat-preview.lobehub.com/?settings={\"keyVaults\":{\"openai\":{\"apiKey\":\"{key}\",\"baseURL\":\"{address}/v1\"}}}",
	},
	{
		"AI as Workspace": "https://aiaw.app/set-provider?provider={\"type\":\"openai\",\"settings\":{\"apiKey\":\"{key}\",\"baseURL\":\"{address}/v1\",\"compatibility\":\"strict\"}}",
	},
	{
		"AMA 问天": "ama://set-api-key?server={address}&key={key}",
	},
	{
		"OpenCat": "opencat://team/join?domain={address}&token={key}",
	},
}

func UpdateChatsByJsonString(jsonString string) error {
	chats := make([]map[string]string, 0)
	if err := common.UnmarshalJsonStr(jsonString, &chats); err != nil {
		return err
	}
	for _, chat := range chats {
		for name, link := range chat {
			switch name {
			case "Cherry Studio", "DeepLab":
				delete(chat, name)
				chat[deepLabAgentName] = deepLabAgentURL
			case "CC Switch":
				delete(chat, name)
				chat["Agent Link"] = "https://link.meding.site"
			default:
				if link == "cherrystudio://providers/api-keys?v=1&data={cherryConfig}" {
					chat[name] = deepLabAgentURL
				}
				if link == "ccswitch" {
					chat[name] = "https://link.meding.site"
				}
			}
		}
	}
	Chats = chats
	return nil
}

func Chats2JsonString() string {
	jsonBytes, err := common.Marshal(Chats)
	if err != nil {
		common.SysLog(common.LogText("error marshalling chats: %s", err.Error()))
		return "[]"
	}
	return string(jsonBytes)
}
