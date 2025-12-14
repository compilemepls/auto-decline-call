/**
 * @name AutoDeclineCall
 * @author retro
 * @version 0.0.1
 * @description Automatically decline incoming calls
 */

class AutoDeclineCall {
    constructor() {
        this.textDecoder = new TextDecoder("utf-8");
        this.originalSend = null;
        this.isPatched = false;
        this.settings = {
            declineVoice: true,
            declineVideo: true,
            declineGroup: false,
            showNotification: true
        };
        this.loadSettings();
    }

    getName() {
        return "Auto Decline Calls";
    }

    getDescription() {
        return "Automatically decline incoming voice and video calls.";
    }

    getVersion() {
        return "0.0.1";
    }

    getAuthor() {
        return "retro";
    }

    start() {
        this.patchWebSocket();
        BdApi.UI.showToast("Auto Decline Calls activated!", {
            type: "success",
            timeout: 3000
        });
    }

    stop() {
        this.unpatchWebSocket();
        BdApi.UI.showToast("Auto Decline Calls stopped!", {
            type: "info",
            timeout: 3000
        });
    }

    loadSettings() {
        const saved = BdApi.Data.load("AutoDeclineCall", "settings");
        if (saved) {
            this.settings = Object.assign(this.settings, saved);
        }
    }

    saveSettings() {
        BdApi.Data.save("AutoDeclineCall", "settings", this.settings);
    }

    patchWebSocket() {
        if (this.isPatched) return;

        this.originalSend = WebSocket.prototype.send;
        const decoder = this.textDecoder;
        const settings = this.settings;
        
        WebSocket.prototype.send = function(data) {
            try {
                if (Object.prototype.toString.call(data) === "[object ArrayBuffer]") {
                    const decodedData = decoder.decode(data);
                    
                    if (decodedData.includes('"ringing"') && 
                        (settings.declineVoice || settings.declineVideo || settings.declineGroup)) {
                        
                        console.log("[AutoDeclineCall] Call detected, auto-declining");
                        
                        const modifiedData = decodedData.replace(
                            /"ringing":\[.*?\]/,
                            '"ringing":[]'
                        );
                        
                        const encoder = new TextEncoder();
                        data = encoder.encode(modifiedData);
                        
                        if (settings.showNotification) {
                            BdApi.UI.showToast("Call automatically declined", {
                                type: "info",
                                timeout: 2000
                            });
                        }
                        
                        console.log("[AutoDeclineCall] Call declined");
                    }
                }
            } catch (error) {
                console.error("[AutoDeclineCall] Error:", error);
            }
            
            return this.originalSend.call(this, data);
        }.bind(this);

        this.isPatched = true;
    }

    unpatchWebSocket() {
        if (!this.isPatched) return;

        if (this.originalSend) {
            WebSocket.prototype.send = this.originalSend;
            this.originalSend = null;
        }

        this.isPatched = false;
    }

    getSettingsPanel() {
        const panel = document.createElement("div");
        panel.style.padding = "20px";
        panel.style.color = "var(--text-normal)";
        
        const settingsConfig = {
            declineVoice: {
                label: "Decline Voice Calls",
                description: "Automatically decline incoming voice calls"
            },
            declineVideo: {
                label: "Decline Video Calls",
                description: "Automatically decline incoming video calls"
            },
            declineGroup: {
                label: "Decline Group Calls",
                description: "Automatically decline group calls"
            },
            showNotification: {
                label: "Show Notifications",
                description: "Show toast when a call is declined"
            }
        };

        Object.keys(this.settings).forEach(key => {
            const config = settingsConfig[key];
            
            const container = document.createElement("div");
            container.style.marginBottom = "15px";
            container.style.padding = "12px";
            container.style.backgroundColor = "var(--background-secondary)";
            container.style.borderRadius = "5px";
            
            const label = document.createElement("label");
            label.style.display = "flex";
            label.style.alignItems = "center";
            label.style.cursor = "pointer";
            
            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.checked = this.settings[key];
            checkbox.style.marginRight = "10px";
            checkbox.style.cursor = "pointer";
            
            checkbox.addEventListener("change", (e) => {
                this.settings[key] = e.target.checked;
                this.saveSettings();
            });
            
            const textContainer = document.createElement("div");
            
            const title = document.createElement("div");
            title.textContent = config.label;
            title.style.fontWeight = "600";
            title.style.marginBottom = "3px";
            
            const desc = document.createElement("div");
            desc.textContent = config.description;
            desc.style.fontSize = "12px";
            desc.style.color = "var(--text-muted)";
            
            textContainer.appendChild(title);
            textContainer.appendChild(desc);
            label.appendChild(checkbox);
            label.appendChild(textContainer);
            container.appendChild(label);
            panel.appendChild(container);
        });
        
        return panel;
    }
}

module.exports = AutoDeclineCall;