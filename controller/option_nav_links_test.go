package controller

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/setting/operation_setting"
	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestTopNavExternalLinkOptions(t *testing.T) {
	gin.SetMode(gin.TestMode)
	modelManagementDB(t, "sqlite", "")

	gs := operation_setting.GetGeneralSetting()
	origLeaderboard := gs.ModelLeaderboardLink
	origDeepLab := gs.DeepLabLink
	origAgent := gs.AgentLink
	t.Cleanup(func() {
		gs.ModelLeaderboardLink = origLeaderboard
		gs.DeepLabLink = origDeepLab
		gs.AgentLink = origAgent
	})

	cases := []struct {
		name      string
		key       string
		value     string
		wantOK    bool
		wantSaved string
	}{
		{
			name:      "model leaderboard valid https trimmed",
			key:       "general_setting.model_leaderboard_link",
			value:     "  https://artificialanalysis.ai/zh/models  ",
			wantOK:    true,
			wantSaved: "https://artificialanalysis.ai/zh/models",
		},
		{
			name:      "model leaderboard empty hides link",
			key:       "general_setting.model_leaderboard_link",
			value:     "  ",
			wantOK:    true,
			wantSaved: "",
		},
		{
			name:   "model leaderboard reject javascript scheme",
			key:    "general_setting.model_leaderboard_link",
			value:  "javascript:alert(1)",
			wantOK: false,
		},
		{
			name:      "deeplab valid https trimmed",
			key:       "general_setting.deeplab_link",
			value:     "  https://deeplab.meding.site  ",
			wantOK:    true,
			wantSaved: "https://deeplab.meding.site",
		},
		{
			name:      "agent-link valid http",
			key:       "general_setting.agent_link",
			value:     "http://link.internal:8080/app",
			wantOK:    true,
			wantSaved: "http://link.internal:8080/app",
		},
		{
			name:      "deeplab empty hides link",
			key:       "general_setting.deeplab_link",
			value:     "   ",
			wantOK:    true,
			wantSaved: "",
		},
		{
			name:      "agent-link empty hides link",
			key:       "general_setting.agent_link",
			value:     "",
			wantOK:    true,
			wantSaved: "",
		},
		{
			name:   "reject javascript scheme",
			key:    "general_setting.deeplab_link",
			value:  "javascript:alert(1)",
			wantOK: false,
		},
		{
			name:   "reject ftp scheme",
			key:    "general_setting.agent_link",
			value:  "ftp://example.com",
			wantOK: false,
		},
		{
			name:   "reject missing host",
			key:    "general_setting.deeplab_link",
			value:  "https://",
			wantOK: false,
		},
		{
			name:   "reject plain text",
			key:    "general_setting.agent_link",
			value:  "not-a-url",
			wantOK: false,
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			var resp struct {
				Success bool   `json:"success"`
				Message string `json:"message"`
			}
			modelManagementRequest(t, UpdateOption, http.MethodPut, "/api/option/", OptionUpdateRequest{
				Key:   tc.key,
				Value: tc.value,
			}, &resp)

			assert.Equal(t, tc.wantOK, resp.Success, resp.Message)
			if !tc.wantOK {
				assert.Equal(t, "Please enter a valid HTTP(S) URL", resp.Message)
				return
			}

			rec := httptest.NewRecorder()
			ctx, _ := gin.CreateTestContext(rec)
			ctx.Request = httptest.NewRequest(http.MethodGet, "/api/status", nil)
			GetStatus(ctx)
			var status struct {
				Success bool           `json:"success"`
				Data    map[string]any `json:"data"`
			}
			require.NoError(t, common.Unmarshal(rec.Body.Bytes(), &status))
			require.True(t, status.Success)

			field := "deeplab_link"
			switch tc.key {
			case "general_setting.model_leaderboard_link":
				field = "model_leaderboard_link"
			case "general_setting.agent_link":
				field = "agent_link"
			}
			assert.Equal(t, tc.wantSaved, status.Data[field])
		})
	}
}
