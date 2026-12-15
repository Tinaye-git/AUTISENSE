(function () {
  const FAMILY_CODE_PATTERN = /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/;
  const DEMO_FAMILY_CODE = "DEMO01";
  const CALL_TIMEOUT_MS = 45_000;
  // Planned production design: use backend-issued, short-lived call tokens tied to the logged-in account and a TURN server.
  const PEER_OPTIONS = {
    config: {
      // Some mobile or college networks may require a TURN server.
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
    }
  };

  function makeElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function createCallOverlay() {
    const overlay = makeElement("div", "call-overlay");
    overlay.hidden = true;
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "call-overlay-title");

    const panel = makeElement("section", "call-panel");
    const title = makeElement("h2", "", "Internet call");
    title.id = "call-overlay-title";
    const prototypeLabel = makeElement("span", "call-prototype-label", "Prototype call (demo)");
    const detail = makeElement("p", "", "");
    const breathing = makeElement("div", "call-breathing-circle");
    breathing.setAttribute("aria-hidden", "true");
    const stage = makeElement("div", "call-video-stage");
    const remoteVideo = makeElement("video", "call-remote-video");
    remoteVideo.autoplay = true;
    remoteVideo.playsInline = true;
    const localVideo = makeElement("video", "call-local-video");
    localVideo.autoplay = true;
    localVideo.muted = true;
    localVideo.playsInline = true;
    const remoteAudio = makeElement("audio", "call-audio");
    remoteAudio.autoplay = true;
    const status = makeElement("p", "call-status", "");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");

    const incomingActions = makeElement("div", "call-answer-actions");
    const answer = makeElement("button", "call-answer-button", "Answer");
    answer.type = "button";
    const decline = makeElement("button", "call-answer-button call-decline-button", "Not now");
    decline.type = "button";
    incomingActions.append(answer, decline);

    const outgoingActions = makeElement("div", "call-outgoing-actions");
    const cancel = makeElement("button", "call-cancel-button", "Cancel");
    cancel.type = "button";
    const callSendMessage = makeElement("button", "call-answer-button", "Send a message");
    callSendMessage.type = "button";
    callSendMessage.hidden = true;
    outgoingActions.append(cancel, callSendMessage);

    const controls = makeElement("div", "call-controls");
    const mute = makeElement("button", "call-control-button", "🎙️ Mute");
    mute.type = "button";
    const camera = makeElement("button", "call-control-button", "📷 Camera off");
    camera.type = "button";
    const hangup = makeElement("button", "call-control-button call-hangup-button", "🔴 Hang up");
    hangup.type = "button";
    controls.append(mute, camera, hangup);

    const endedActions = makeElement("div", "call-ended-actions");
    const retry = makeElement("button", "call-answer-button", "Try again");
    retry.type = "button";
    const sendMessage = makeElement("button", "call-answer-button", "Send a message");
    sendMessage.type = "button";
    endedActions.append(retry, sendMessage);

    const fallback = makeElement("div", "call-fallback");
    const backup = makeElement("button", "call-backup-button", "Use backup room");
    backup.type = "button";
    backup.hidden = true;
    fallback.append(backup);

    const busyBanner = makeElement("section", "call-busy-banner");
    busyBanner.hidden = true;
    busyBanner.setAttribute("role", "status");
    busyBanner.setAttribute("aria-live", "polite");
    const busyMessage = makeElement("p", "call-busy-message");
    const busyActions = makeElement("div", "call-busy-actions");
    const finishFirst = makeElement("button", "call-answer-button", "Finish this call first");
    finishFirst.type = "button";
    const oneMinute = makeElement("button", "call-answer-button", "Send 'One minute'");
    oneMinute.type = "button";
    const switchCall = makeElement("button", "call-answer-button call-switch-button");
    switchCall.type = "button";
    busyActions.append(finishFirst, oneMinute, switchCall);
    busyBanner.append(busyMessage, busyActions);

    const callbackBanner = makeElement("section", "call-callback-banner");
    callbackBanner.hidden = true;
    callbackBanner.setAttribute("role", "status");
    callbackBanner.setAttribute("aria-live", "polite");
    const callbackMessage = makeElement("p", "call-busy-message");
    const callbackButton = makeElement("button", "call-answer-button", "Call back");
    callbackButton.type = "button";
    callbackBanner.append(callbackMessage, callbackButton);

    const helpBanner = makeElement("section", "call-help-banner");
    helpBanner.hidden = true;
    helpBanner.setAttribute("role", "alert");
    helpBanner.setAttribute("aria-live", "assertive");
    const helpMessage = makeElement("p", "call-busy-message");
    const helpDismiss = makeElement("button", "call-answer-button", "Acknowledge");
    helpDismiss.type = "button";
    helpBanner.append(helpMessage, helpDismiss);

    const childActiveCancel = makeElement("button", "call-cancel-button call-active-cancel", "Cancel call");
    childActiveCancel.type = "button";
    childActiveCancel.hidden = true;

    stage.append(remoteVideo, localVideo, remoteAudio);
    panel.append(title, prototypeLabel, detail, breathing, stage, status, incomingActions, outgoingActions, controls, endedActions, fallback);
    overlay.append(panel);
    document.body.append(overlay, busyBanner, callbackBanner, helpBanner, childActiveCancel);

    return {
      overlay, title, detail, breathing, stage, remoteVideo, localVideo,
      remoteAudio, status, incomingActions, answer, decline, outgoingActions,
      cancel, callSendMessage, controls, mute, camera, hangup, endedActions, retry,
      sendMessage, backup, busyBanner, busyMessage, finishFirst, oneMinute,
      switchCall, callbackBanner, callbackMessage, callbackButton, helpBanner,
      helpMessage, helpDismiss, childActiveCancel
    };
  }

  function accountFamilyCode() {
    const account = getAccount();
    return account && typeof account.familyCode === "string"
      ? account.familyCode.toUpperCase()
      : "";
  }

  function linkedFamilyCode() {
    try {
      return (localStorage.getItem("autisense_child_family_code") || "").toUpperCase();
    } catch (error) {
      console.warn("[AutiSense Calls] Could not read this device's pairing:", error);
      return "";
    }
  }

  function pairedChildId() {
    try {
      const childId = localStorage.getItem("autisense_child_id") || "";
      return /^[A-Za-z0-9_-]{1,80}$/.test(childId) ? childId : "";
    } catch (error) {
      console.warn("[AutiSense Calls] Could not read this device's paired child ID:", error);
      return "";
    }
  }

  async function resolveFamilyCode(role) {
    const demoMode = checkIsDemo();
    if (demoMode) return DEMO_FAMILY_CODE;
    if (role === "child") {
      try {
        if (localStorage.getItem("autisense_device_unpaired") === "1") return "";
      } catch (error) {
        console.warn("[AutiSense Calls] Could not check this device's pairing state:", error);
      }
      if (linkedFamilyCode()) return linkedFamilyCode();
      if (accountFamilyCode()) return accountFamilyCode();
    }
    if (accountFamilyCode()) return accountFamilyCode();

    const marker = getStorage("autisense_session", null);
    if (!marker || !Number.isInteger(marker.userId)) return "";
    try {
      const result = await accountApiRequest("/api/me");
      setAuthenticatedAccount(result.user);
      return accountFamilyCode();
    } catch (error) {
      console.warn("[AutiSense Calls] Could not load the family call code:", error);
      return "";
    }
  }

  class CallController {
    constructor(role, familyCode) {
      this.role = role;
      this.familyCode = familyCode;
      this.peer = null;
      this.peerRetryCount = 0;
      this.peerRetryTimer = null;
      this.peerUnavailableRetryCount = 0;
      this.retryCallTimer = null;
      this.reconnectTimer = null;
      this.callTimer = null;
      this.ringTimer = null;
      this.ringContext = null;
      this.currentCall = null;
      this.localStream = null;
      this.incomingCall = null;
      this.callType = "audio";
      this.callState = "idle";
      this.callDirection = "";
      this.connected = false;
      this.closingLocally = false;
      this.muted = false;
      this.cameraEnabled = false;
      this.failedCalls = 0;
      this.missedCallLogged = false;
      this.notification = null;
      this.callStatusConnection = null;
      this.callStatusConnections = new Map();
      this.deferredIncomingCall = null;
      this.callBusy = false;
      this.pendingHelpActivity = null;
      this.helpNotice = null;
      this.locationDataConnection = null;
      this.currentLocationControlConnection = null;
      this.locationRetryTimer = null;
      this.locationConnectTimeout = null;
      this.locationRetryCount = 0;
      this.locationAcknowledgementTimer = null;
      this.childLocationWatchId = null;
      this.childLocationEnabled = false;
      this.childLocationSendTimer = null;
      this.lastKnownChildLocation = null;
      this.lastSentLocation = null;
      this.latestLocations = new Map();
      this.locationStatuses = new Map();
      this.locationSimulationTimer = null;
      this.locationSimulationIndex = 0;
      this.locationDebugMessages = [];
      const activeChild = typeof getActiveChild === "function" ? getActiveChild() : null;
      const requestedChildId = role === "child"
        ? pairedChildId() || (activeChild && (activeChild.childId || activeChild.id)) || "default_child"
        : (activeChild && (activeChild.childId || activeChild.id)) || "";
      this.childId = /^[A-Za-z0-9_-]{1,80}$/.test(requestedChildId)
        ? requestedChildId
        : "";
      this.outgoingChildId = "";
      this.outgoingRemotePeerId = "";
      this.incomingChildId = "";
      this.ui = createCallOverlay();
      this.statusElement = document.getElementById(
        role === "child" ? "child-call-status" : "caregiver-call-status"
      );
      this.peerId = role === "caregiver"
        ? `autisense-${this.familyCode}-caregiver`
        : `autisense-${this.familyCode}-child-${this.childId}`;
      this.remotePeerId = role === "child"
        ? `autisense-${this.familyCode}-caregiver`
        : this.childPeerId(this.childId);
      this.debugLine = null;
      if (new URLSearchParams(window.location.search).get("debug") === "1" && this.statusElement) {
        this.debugLine = makeElement("p", "call-debug-line");
        this.statusElement.insertAdjacentElement("afterend", this.debugLine);
        this.updateDebugLine();
      }
      this.bindUI();
      if (role === "caregiver") this.renderPersistentHelpNotice();
      this.updateBackupControls();
      this.setStatus("Connecting to the call service…");
      this.registerPeer(false);
    }

    childPeerId(childId) {
      return `autisense-${this.familyCode}-child-${childId}`;
    }

    setChildId(childId) {
      if (this.role !== "caregiver") return;
      const safeChildId = typeof childId === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(childId)
        ? childId
        : "";
      if (safeChildId !== this.childId) {
        this.stopLocationSimulation();
        window.clearTimeout(this.locationRetryTimer);
        window.clearTimeout(this.locationConnectTimeout);
        this.locationRetryCount = 0;
        window.clearTimeout(this.locationAcknowledgementTimer);
        if (this.locationDataConnection) {
          this.locationDataConnection.close();
          this.locationDataConnection = null;
        }
      }
      this.childId = safeChildId;
      this.remotePeerId = safeChildId ? this.childPeerId(safeChildId) : "";
      this.updateDebugLine();
      this.updateChildPairingLink(Boolean(this.unpairLinkActive));
      const buttons = document.querySelectorAll("[data-call-type]");
      buttons.forEach(button => { button.disabled = !safeChildId || !this.peer || !this.peer.open; });
      if (!safeChildId) this.setStatus("Add or select a child profile before calling.");
      this.connectLocationData();
      this.notifyLocationChange(safeChildId);
    }

    getLatestLocation(childId) {
      return this.latestLocations.get(childId) || null;
    }

    getLocationStatus(childId) {
      return this.locationStatuses.get(childId) || "";
    }

    notifyLocationChange(childId) {
      window.dispatchEvent(new CustomEvent("autisense-location-update", {
        detail: { childId }
      }));
    }

    setLocationStatus(childId, message) {
      if (!childId) return;
      this.locationStatuses.set(childId, message);
      this.notifyLocationChange(childId);
    }

    isLocationSharingEnabled(childId) {
      return getChildren().some(child =>
        (child.childId || child.id) === childId && child.locationSharingEnabled === true
      );
    }

    setLocationSharingEnabled(childId, enabled) {
      if (this.role !== "caregiver" || childId !== this.childId) return;
      if (enabled) {
        this.locationRetryCount = 0;
        this.setLocationStatus(childId, "Connecting...");
        this.connectLocationData();
        return;
      }
      this.stopLocationSimulation();
      window.clearTimeout(this.locationRetryTimer);
      window.clearTimeout(this.locationConnectTimeout);
      this.latestLocations.delete(childId);
      this.setLocationStatus(childId, "Location sharing is off for this child.");
      if (this.locationDataConnection && this.locationDataConnection.open) {
        this.sendLocationData(this.locationDataConnection, {
          type: "location:control",
          action: "stop",
          childId
        });
        window.clearTimeout(this.locationAcknowledgementTimer);
        this.locationAcknowledgementTimer = window.setTimeout(() => {
          const connection = this.locationDataConnection;
          this.locationDataConnection = null;
          if (connection) connection.close();
        }, 800);
      } else if (this.locationDataConnection) {
        this.locationDataConnection.close();
        this.locationDataConnection = null;
      }
      this.notifyLocationChange(childId);
    }

    forgetLocation(childId) {
      if (this.role !== "caregiver") return;
      if (this.childId === childId) this.setLocationSharingEnabled(childId, false);
      this.latestLocations.delete(childId);
      this.locationStatuses.delete(childId);
      this.notifyLocationChange(childId);
    }

    clearLocationData() {
      if (this.role !== "caregiver") return;
      this.stopLocationSimulation();
      window.clearTimeout(this.locationRetryTimer);
      window.clearTimeout(this.locationConnectTimeout);
      window.clearTimeout(this.locationAcknowledgementTimer);
      if (this.locationDataConnection) {
        this.locationDataConnection.close();
        this.locationDataConnection = null;
      }
      this.latestLocations.clear();
      this.locationStatuses.clear();
      this.notifyLocationChange(this.childId);
    }

    sendLocationData(connection, data) {
      if (!connection || !connection.open) return false;
      try {
        connection.send(data);
        return true;
      } catch (error) {
        console.warn("[AutiSense Location] Could not send a location message:", error);
        return false;
      }
    }

    connectLocationData() {
      if (this.role !== "caregiver" || !this.childId ||
          !this.isLocationSharingEnabled(this.childId)) return;
      if (!this.peer || !this.peer.open || this.peer.destroyed) {
        this.setLocationStatus(this.childId, "Connecting...");
        return;
      }
      if (this.locationDataConnection) return;

      window.clearTimeout(this.locationRetryTimer);
      const childId = this.childId;
      const childPeerId = this.childPeerId(childId);
      this.logLocationDebug(`Connecting to ${childPeerId}`);
      this.setLocationStatus(childId, "Connecting...");
      let connection;
      try {
        connection = this.peer.connect(childPeerId, {
          reliable: true,
          metadata: { type: "location", childId }
        });
      } catch (error) {
        console.warn("[AutiSense Location] Could not open the child data connection:", error);
        this.scheduleLocationReconnect(childId);
        return;
      }
      if (!connection) {
        this.scheduleLocationReconnect(childId);
        return;
      }
      this.locationDataConnection = connection;
      this.locationConnectTimeout = window.setTimeout(() => {
        if (this.locationDataConnection === connection && !connection.open) {
          this.failLocationConnection(childId, connection, true);
        }
      }, 5000);
      connection.on("open", () => {
        if (this.locationDataConnection !== connection || this.childId !== childId ||
            !this.isLocationSharingEnabled(childId)) {
          connection.close();
          return;
        }
        window.clearTimeout(this.locationConnectTimeout);
        this.locationConnectTimeout = null;
        this.locationRetryCount = 0;
        this.setLocationStatus(childId, "Connected");
        this.sendLocationData(connection, {
          type: "location:control",
          action: "start",
          childId
        });
      });
      connection.on("data", data => {
        if (this.locationDataConnection === connection) this.receiveLocationData(data, childId);
      });
      connection.on("close", () => {
        if (this.locationDataConnection !== connection) return;
        window.clearTimeout(this.locationConnectTimeout);
        this.locationConnectTimeout = null;
        this.locationDataConnection = null;
        if (this.isLocationSharingEnabled(childId) && this.childId === childId) {
          this.scheduleLocationReconnect(childId);
        }
      });
      connection.on("error", error => {
        console.warn("[AutiSense Location] Child location connection failed:", error);
        if (this.locationDataConnection === connection) {
          this.failLocationConnection(childId, connection);
        }
      });
    }

    failLocationConnection(childId, connection, retryImmediately = false) {
      if (this.locationDataConnection !== connection) return;
      window.clearTimeout(this.locationConnectTimeout);
      this.locationConnectTimeout = null;
      this.locationDataConnection = null;
      connection.close();
      if (this.isLocationSharingEnabled(childId) && this.childId === childId) {
        this.scheduleLocationReconnect(childId, retryImmediately ? 0 : 5000);
      }
    }

    scheduleLocationReconnect(childId, delay = 5000) {
      window.clearTimeout(this.locationRetryTimer);
      if (this.locationRetryCount >= 5) {
        this.setLocationStatus(childId, "Child app is not open");
        return;
      }
      this.locationRetryCount += 1;
      this.setLocationStatus(childId, "Connecting...");
      this.locationRetryTimer = window.setTimeout(() => {
        this.locationRetryTimer = null;
        if (this.childId === childId && this.isLocationSharingEnabled(childId)) {
          this.connectLocationData();
        }
      }, delay);
    }

    receiveLocationData(data, expectedChildId) {
      if (!data || typeof data !== "object" || data.childId !== expectedChildId ||
          this.childId !== expectedChildId || !this.isLocationSharingEnabled(expectedChildId)) return;
      if (data.type === "location:stopped") {
        window.clearTimeout(this.locationAcknowledgementTimer);
        const connection = this.locationDataConnection;
        this.locationDataConnection = null;
        if (connection) connection.close();
        return;
      }
      if (data.type === "location:error") {
        const messages = {
          permission_denied: "Location permission not allowed",
          unavailable: "Location is unavailable on this device. Check its location settings.",
          timeout: "The location request timed out. Waiting for another update…",
          insecure_origin: "Location sharing needs HTTPS or localhost on the child's device."
        };
        this.setLocationStatus(expectedChildId, messages[data.error] || "Location could not be read on the child's device.");
        return;
      }
      if (data.type !== "location:update" ||
          !Number.isFinite(data.lat) || data.lat < -90 || data.lat > 90 ||
          !Number.isFinite(data.lng) || data.lng < -180 || data.lng > 180 ||
          !Number.isFinite(data.accuracy) || data.accuracy < 0 ||
          !Number.isFinite(data.timestamp)) return;

      const point = {
        childId: expectedChildId,
        lat: data.lat,
        lng: data.lng,
        accuracy: data.accuracy,
        timestamp: data.timestamp,
        simulated: data.simulated === true
      };
      if (this.isLocationSimulationActive()) return;
      this.logLocationDebug("Received location");
      this.latestLocations.set(expectedChildId, point);
      this.setLocationStatus(expectedChildId, point.simulated ? "Simulated" : "Connected");
    }

    receiveLocationConnection(connection) {
      const expectedCaregiver = `autisense-${this.familyCode}-caregiver`;
      if (connection.peer === expectedCaregiver && connection.metadata &&
          connection.metadata.type === "call-status" &&
          connection.metadata.childId === this.childId &&
          linkedFamilyCode() === this.familyCode) {
        this.callStatusConnection = connection;
        connection.on("data", data => {
          if (this.callStatusConnection === connection) this.receiveCaregiverStatusMessage(data);
        });
        connection.on("close", () => {
          if (this.callStatusConnection === connection) this.callStatusConnection = null;
        });
        connection.on("error", error => {
          console.warn("[AutiSense Calls] Caregiver status connection failed:", error);
          if (this.callStatusConnection === connection) {
            this.callStatusConnection = null;
            this.setStatus("Your message could not reach your grown-up. Please try again.");
          }
        });
        return;
      }
      if (connection.peer !== expectedCaregiver ||
          !connection.metadata || connection.metadata.type !== "location" ||
          connection.metadata.childId !== this.childId ||
          connection.metadata.childId !== pairedChildId() ||
          linkedFamilyCode() !== this.familyCode) {
        connection.close();
        return;
      }
      if (this.currentLocationControlConnection &&
          this.currentLocationControlConnection !== connection) {
        this.stopChildLocationSharing();
        this.currentLocationControlConnection.close();
      }
      this.currentLocationControlConnection = connection;
      connection.on("data", data => this.receiveLocationControl(connection, data));
      connection.on("close", () => {
        if (this.currentLocationControlConnection === connection) {
          this.currentLocationControlConnection = null;
        }
        if (this.childLocationEnabled) this.stopChildLocationSharing();
      });
    }

    receiveCallStatusConnection(connection) {
      const childPeerPrefix = `autisense-${this.familyCode}-child-`;
      const peerChildId = typeof connection.peer === "string" &&
        connection.peer.startsWith(childPeerPrefix)
        ? connection.peer.slice(childPeerPrefix.length)
        : "";
      const metadataChildId = connection.metadata &&
        typeof connection.metadata.childId === "string"
        ? connection.metadata.childId
        : "";
      const childId = peerChildId || metadataChildId;
      const knownChild = typeof getChildren === "function" && getChildren().some(child =>
        (child.childId || child.id) === childId
      );
      if (this.role !== "caregiver" || !knownChild || childId !== metadataChildId ||
          !connection.metadata || connection.metadata.type !== "call-status") {
        connection.close();
        return;
      }

      const previous = this.callStatusConnections.get(childId);
      if (previous && previous !== connection) previous.close();
      this.callStatusConnections.set(childId, connection);
      connection.on("data", data => {
        if (this.callStatusConnections.get(childId) === connection) {
          this.receiveChildStatusMessage(connection, childId, data);
        }
      });
      connection.on("close", () => {
        if (this.callStatusConnections.get(childId) === connection) {
          this.callStatusConnections.delete(childId);
        }
      });
      connection.on("error", error => {
        console.warn("[AutiSense Calls] Child status connection failed:", error);
        if (this.callStatusConnections.get(childId) === connection) {
          this.callStatusConnections.delete(childId);
        }
      });
    }

    connectCaregiverStatusChannel(childId, message) {
      if (!this.peer || !this.peer.open || !childId) return false;
      let connection = this.callStatusConnections.get(childId);
      if (!connection) {
        try {
          connection = this.peer.connect(this.childPeerId(childId), {
            reliable: true,
            metadata: { type: "call-status", childId }
          });
        } catch (error) {
          console.warn("[AutiSense Calls] Could not open the child status channel:", error);
          return false;
        }
        if (!connection) return false;
        this.callStatusConnections.set(childId, connection);
        connection.on("data", data => {
          if (this.callStatusConnections.get(childId) === connection) {
            this.receiveChildStatusMessage(connection, childId, data);
          }
        });
        connection.on("close", () => {
          if (this.callStatusConnections.get(childId) === connection) {
            this.callStatusConnections.delete(childId);
          }
        });
        connection.on("error", error => {
          console.warn("[AutiSense Calls] Child status connection failed:", error);
          if (this.callStatusConnections.get(childId) === connection) {
            this.callStatusConnections.delete(childId);
          }
        });
      }
      if (connection.open) return this.sendCallStatus(connection, message);
      connection.on("open", () => {
        if (this.callStatusConnections.get(childId) === connection) {
          this.sendCallStatus(connection, message);
        }
      });
      return true;
    }

    sendCallStatusToChild(childId, message) {
      const connection = this.callStatusConnections.get(childId);
      if (connection && connection.open) return this.sendCallStatus(connection, message);
      return this.connectCaregiverStatusChannel(childId, message);
    }

    receiveChildStatusMessage(connection, childId, data) {
      if (!data || typeof data !== "object" || data.childId !== childId) return;
      if (data.type === "call:request") {
        if (this.callState === "active") {
          this.sendCallStatus(connection, {
            type: "call:busy",
            childId
          });
        }
        return;
      }
      if (data.type === "call:cancel") {
        const deferred = this.deferredIncomingCall;
        if (deferred && deferred.childId === childId) {
          deferred.cancelled = true;
          this.deferredIncomingCall = null;
          this.ui.busyBanner.hidden = true;
          if (deferred.call && !deferred.closed) deferred.call.close();
        }
        return;
      }
      if (data.type === "help:request") {
        const activity = typeof logActivity === "function"
          ? logActivity("call", { action: "help-request" }, childId)
          : null;
        if (!activity) {
          console.warn("[AutiSense Calls] Could not persist the child's help request.");
          this.sendCallStatus(connection, { type: "help:failed", childId });
          return;
        }
        this.pendingHelpActivity = activity;
        this.renderPersistentHelpNotice();
        if (typeof renderAllCaregiverViews === "function") renderAllCaregiverViews();
        this.sendCallStatus(connection, { type: "help:received", childId });
      }
    }

    connectChildStatusChannel(messageType) {
      if (this.role !== "child" || !this.peer || !this.peer.open) return;
      if (this.callStatusConnection && this.callStatusConnection.open) {
        return this.sendCallStatus(this.callStatusConnection, {
          type: messageType,
          childId: this.childId
        });
      }
      if (this.callStatusConnection) this.callStatusConnection.close();
      let connection;
      try {
        connection = this.peer.connect(`autisense-${this.familyCode}-caregiver`, {
          reliable: true,
          metadata: { type: "call-status", childId: this.childId }
        });
      } catch (error) {
        console.warn("[AutiSense Calls] Could not open the caregiver status channel:", error);
        return;
      }
      if (!connection) return;
      this.callStatusConnection = connection;
      connection.on("open", () => {
        if (this.callStatusConnection !== connection) return;
        this.sendCallStatus(connection, { type: messageType, childId: this.childId });
      });
      connection.on("data", data => {
        if (this.callStatusConnection === connection) this.receiveCaregiverStatusMessage(data);
      });
      connection.on("close", () => {
        if (this.callStatusConnection === connection) this.callStatusConnection = null;
      });
      connection.on("error", error => {
        console.warn("[AutiSense Calls] Caregiver status connection failed:", error);
        if (this.callStatusConnection === connection) {
          this.callStatusConnection = null;
          this.setStatus("Your message could not reach your grown-up. Please try again.");
        }
      });
      return true;
    }

    receiveCaregiverStatusMessage(data) {
      if (!data || typeof data !== "object" || data.childId !== this.childId) return;
      if (data.type === "call:busy") {
        this.callBusy = true;
        this.ui.title.textContent = "Your grown-up knows you called and will come soon";
        this.ui.detail.textContent = "";
        this.ui.status.textContent = "You can wait, send a message, or cancel.";
        this.ui.callSendMessage.hidden = false;
        this.ui.sendMessage.hidden = false;
      } else if (data.type === "call:message" && typeof data.message === "string") {
        this.ui.status.textContent = data.message;
        if (typeof showToastSpeech === "function") showToastSpeech(data.message);
      } else if (data.type === "help:received") {
        this.setStatus("Your grown-up knows you need help.");
      } else if (data.type === "help:failed") {
        this.setStatus("Your help request could not be saved. Please try again.");
      }
    }

    sendCallStatus(connection, message) {
      if (!connection || !connection.open) return false;
      try {
        connection.send(message);
        return true;
      } catch (error) {
        console.warn("[AutiSense Calls] Could not send a call status message:", error);
        return false;
      }
    }

    sendHelpRequest() {
      if (this.role !== "child") return;
      const button = document.getElementById("child-call-help-button");
      if (button) button.disabled = true;
      if (!this.peer || !this.peer.open) {
        this.setStatus("The call service is reconnecting. Please try again.");
        if (button) window.setTimeout(() => { button.disabled = false; }, 3000);
        return;
      }
      let sent = false;
      if (this.callStatusConnection && this.callStatusConnection.open) {
        sent = this.sendCallStatus(this.callStatusConnection, {
          type: "help:request",
          childId: this.childId
        });
      } else {
        sent = this.connectChildStatusChannel("help:request");
      }
      if (!sent) this.setStatus("Your help request could not be sent. Please try again.");
      window.setTimeout(() => {
        if (button) button.disabled = false;
      }, 3000);
    }

    renderPersistentHelpNotice() {
      if (this.role !== "caregiver") return;
      const activities = typeof getActivities === "function" ? getActivities() : [];
      const request = activities.find(item =>
        item && item.type === "call" && item.value &&
        item.value.action === "help-request" && !item.ackAt
      );
      if (!request) {
        this.ui.helpBanner.hidden = true;
        return;
      }
      const child = typeof getChildren === "function"
        ? getChildren().find(item => (item.childId || item.id) === request.childId)
        : null;
      this.pendingHelpActivity = request;
      this.ui.helpMessage.textContent = `${child && child.name ? child.name : "Your child"} needs help.`;
      this.ui.helpBanner.hidden = false;
    }

    dismissHelpNotice() {
      const request = this.pendingHelpActivity;
      if (!request || typeof acknowledgeActivity !== "function" ||
          !acknowledgeActivity(request.id, null, request.childId)) return;
      this.pendingHelpActivity = null;
      this.renderPersistentHelpNotice();
      if (typeof renderAllCaregiverViews === "function") renderAllCaregiverViews();
    }

    receiveLocationControl(connection, data) {
      if (!data || typeof data !== "object" || data.childId !== this.childId ||
          connection !== this.currentLocationControlConnection) return;
      if (data.type !== "location:control") return;
      if (data.action === "start") this.startChildLocationSharing(connection);
      if (data.action === "stop") this.stopChildLocationSharing(connection);
    }

    childLocationMessage(message) {
      const status = document.getElementById("child-location-sharing-status");
      if (status) {
        status.hidden = !message;
        status.textContent = message;
      }
    }

    setChildLocationNotice(enabled) {
      const notice = document.getElementById("location-sharing-notice");
      if (notice) notice.hidden = !enabled;
    }

    startChildLocationSharing(connection) {
      if (this.role !== "child" || connection !== this.currentLocationControlConnection) return;
      if (this.childLocationEnabled) return;
      this.childLocationEnabled = true;
      this.setChildLocationNotice(true);
      this.childLocationMessage("");
      this.lastKnownChildLocation = null;
      this.lastSentLocation = null;
      if (checkIsDemo()) {
        const route = [
          [28.4506, 77.2832],
          [28.4509, 77.2838],
          [28.4513, 77.2835],
          [28.4510, 77.2829],
          [28.4506, 77.2832]
        ];
        let routeIndex = 0;
        const sendSimulatedLocation = () => {
          const [lat, lng] = route[routeIndex % route.length];
          routeIndex += 1;
          this.sendChildLocation(connection, { lat, lng, accuracy: 15 }, true);
        };
        sendSimulatedLocation();
        this.childLocationSendTimer = window.setInterval(sendSimulatedLocation, 10_000);
        return;
      }
      const secureOrigin = window.location.protocol === "https:" ||
        (window.location.protocol === "http:" &&
          ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname));
      if (!secureOrigin) {
        this.setChildLocationNotice(false);
        this.childLocationMessage("Location sharing needs HTTPS or localhost.");
        this.logLocationDebug("Location error: insecure origin");
        this.sendLocationData(connection, {
          type: "location:error",
          error: "insecure_origin",
          childId: this.childId
        });
        return;
      }
      if (!navigator.geolocation || typeof navigator.geolocation.watchPosition !== "function") {
        this.setChildLocationNotice(false);
        this.childLocationMessage("This device cannot share its location.");
        this.logLocationDebug("Location error: geolocation unavailable");
        this.sendLocationData(connection, {
          type: "location:error",
          error: "unavailable",
          childId: this.childId
        });
        return;
      }
      try {
        this.childLocationWatchId = navigator.geolocation.watchPosition(position => {
          if (!this.childLocationEnabled ||
              connection !== this.currentLocationControlConnection ||
              !connection.open) return;
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          const accuracy = position.coords.accuracy;
          if (!Number.isFinite(lat) || !Number.isFinite(lng) || !Number.isFinite(accuracy)) return;
          this.lastKnownChildLocation = { lat, lng, accuracy };
          if (!this.lastSentLocation || Date.now() - this.lastSentLocation.timestamp >= 10_000) {
            this.sendChildLocation(connection, this.lastKnownChildLocation);
          }
        }, error => {
          if (!this.childLocationEnabled || connection !== this.currentLocationControlConnection) return;
          const errorMessage = `Location error (${error.code}): ${error.message || "Unknown geolocation error"}`;
          console.error(`[AutiSense Location] ${errorMessage}`, error);
          this.logLocationDebug(errorMessage);
          if (error.code === error.PERMISSION_DENIED) {
            if (this.childLocationWatchId !== null && navigator.geolocation.clearWatch) {
              navigator.geolocation.clearWatch(this.childLocationWatchId);
            }
            this.childLocationWatchId = null;
            this.childLocationEnabled = false;
            window.clearInterval(this.childLocationSendTimer);
            this.childLocationSendTimer = null;
            this.setChildLocationNotice(false);
            this.childLocationMessage("Location permission not allowed. Ask your grown-up if you want to try again.");
            this.sendLocationData(connection, {
              type: "location:error",
              error: "permission_denied",
              childId: this.childId
            });
          } else if (error.code === error.TIMEOUT) {
            this.childLocationMessage("Waiting for your device to find its location…");
            this.sendLocationData(connection, {
              type: "location:error",
              error: "timeout",
              childId: this.childId
            });
          } else {
            this.childLocationMessage("Your device could not find its location.");
            this.sendLocationData(connection, {
              type: "location:error",
              error: "unavailable",
              childId: this.childId
            });
          }
        }, {
          enableHighAccuracy: true,
          maximumAge: 0,
          timeout: 20_000
        });
        this.childLocationSendTimer = window.setInterval(() => {
          if (this.lastKnownChildLocation) {
            this.sendChildLocation(connection, this.lastKnownChildLocation);
          }
        }, 10_000);
      } catch (error) {
        console.warn("[AutiSense Location] Could not start location sharing:", error);
        this.logLocationDebug(`Location error: ${error.message || "Could not start geolocation"}`);
        this.childLocationWatchId = null;
        this.childLocationEnabled = false;
        this.setChildLocationNotice(false);
        this.childLocationMessage("Location could not start on this device.");
        this.sendLocationData(connection, {
          type: "location:error",
          error: "unavailable",
          childId: this.childId
        });
      }
    }

    sendChildLocation(connection, location, simulated = false) {
      if (!this.childLocationEnabled ||
          connection !== this.currentLocationControlConnection ||
          !connection.open) return;
      const timestamp = Date.now();
      const update = {
        type: "location:update",
        childId: this.childId,
        lat: location.lat,
        lng: location.lng,
        accuracy: location.accuracy,
        timestamp,
        simulated
      };
      if (this.sendLocationData(connection, update)) {
        this.lastSentLocation = { lat: location.lat, lng: location.lng, timestamp };
        this.childLocationMessage("");
        this.logLocationDebug("Location sent");
      }
    }

    stopChildLocationSharing(connection = null) {
      const controlConnection = connection || this.currentLocationControlConnection;
      this.childLocationEnabled = false;
      window.clearInterval(this.childLocationSendTimer);
      this.childLocationSendTimer = null;
      if (this.childLocationWatchId !== null && navigator.geolocation &&
          typeof navigator.geolocation.clearWatch === "function") {
        navigator.geolocation.clearWatch(this.childLocationWatchId);
      }
      this.childLocationWatchId = null;
      this.lastKnownChildLocation = null;
      this.lastSentLocation = null;
      this.setChildLocationNotice(false);
      this.childLocationMessage("");
      if (controlConnection && controlConnection.open) {
        this.sendLocationData(controlConnection, {
          type: "location:stopped",
          childId: this.childId
        });
      }
    }

    logLocationDebug(message) {
      console.log(message);
      this.locationDebugMessages.push(message);
      if (this.locationDebugMessages.length > 4) this.locationDebugMessages.shift();
      this.updateDebugLine();
    }

    distanceBetweenMeters(lat1, lng1, lat2, lng2) {
      const radians = degrees => degrees * Math.PI / 180;
      const latitudeDelta = radians(lat2 - lat1);
      const longitudeDelta = radians(lng2 - lng1);
      const value = Math.sin(latitudeDelta / 2) ** 2 +
        Math.cos(radians(lat1)) * Math.cos(radians(lat2)) *
        Math.sin(longitudeDelta / 2) ** 2;
      const boundedValue = Math.min(1, Math.max(0, value));
      return 6_371_000 * 2 * Math.atan2(Math.sqrt(boundedValue), Math.sqrt(1 - boundedValue));
    }

    isLocationSimulationActive() {
      return this.locationSimulationTimer !== null;
    }

    setLocationSimulation(enabled) {
      if (this.role !== "caregiver" || !checkIsDemo() || !this.childId) return;
      this.stopLocationSimulation();
      if (!enabled) {
        const latest = this.latestLocations.get(this.childId);
        if (latest && latest.simulated) this.latestLocations.delete(this.childId);
        const sharingEnabled = this.isLocationSharingEnabled(this.childId);
        const connected = Boolean(this.locationDataConnection && this.locationDataConnection.open);
        if (!sharingEnabled) {
          this.setLocationStatus(this.childId, "Location sharing is off for this child.");
        } else {
          this.setLocationStatus(this.childId, connected ? "Connected" : "Connecting...");
          if (!connected) this.connectLocationData();
        }
        return;
      }
      this.latestLocations.delete(this.childId);
      const route = [
        [28.4506, 77.2832],
        [28.4509, 77.2838],
        [28.4513, 77.2835],
        [28.4510, 77.2829],
        [28.4506, 77.2832]
      ];
      const update = () => {
        if (!this.childId || !checkIsDemo()) return this.stopLocationSimulation();
        const [lat, lng] = route[this.locationSimulationIndex % route.length];
        this.locationSimulationIndex += 1;
        this.latestLocations.set(this.childId, {
          childId: this.childId,
          lat,
          lng,
          accuracy: 15,
          timestamp: Date.now(),
          simulated: true
        });
        this.setLocationStatus(this.childId, "Simulated location.");
      };
      update();
      this.locationSimulationTimer = window.setInterval(update, 5000);
    }

    stopLocationSimulation() {
      window.clearInterval(this.locationSimulationTimer);
      this.locationSimulationTimer = null;
    }

    setStatus(message) {
      if (this.statusElement) this.statusElement.textContent = message;
    }

    updateDebugLine() {
      if (!this.debugLine) return;
      const registered = Boolean(this.peer && this.peer.open && !this.peer.destroyed);
      const locationEvents = this.locationDebugMessages.length
        ? `; location log: ${this.locationDebugMessages.join(" | ")}`
        : "";
      this.debugLine.textContent = `Call debug: my peer ID ${this.peerId}; target ID ${this.remotePeerId}; registered ${registered ? "yes" : "no"}${locationEvents}`;
    }

    closePeerConnections(peer, remotePeerId) {
      const connections = peer && peer.connections ? peer.connections : {};
      const targets = remotePeerId ? [remotePeerId] : Object.keys(connections);
      targets.forEach(target => {
        (connections[target] || []).forEach(connection => {
          try { connection.close(); } catch (error) {
            console.warn("[AutiSense Calls] Could not close an old peer connection:", error);
          }
        });
      });
    }

    bindUI() {
      document.querySelectorAll("[data-call-type]").forEach(button => {
        button.addEventListener("click", () => this.startOutgoing(button.dataset.callType));
      });
      this.bindChildPairingControls();
      document.querySelectorAll("[data-call-backup]").forEach(button => {
        button.addEventListener("click", () => this.openBackupRoom());
      });
      this.ui.answer.addEventListener("click", () => this.answerIncoming());
      this.ui.decline.addEventListener("click", () => this.declineIncoming());
      this.ui.cancel.addEventListener("click", () => this.cancelOutgoing());
      this.ui.hangup.addEventListener("click", () => this.hangUp());
      this.ui.mute.addEventListener("click", () => this.toggleMute());
      this.ui.camera.addEventListener("click", () => this.toggleCamera());
      this.ui.retry.addEventListener("click", () => {
        this.callState = "idle";
        this.startOutgoing(this.callType);
      });
      this.ui.sendMessage.addEventListener("click", () => {
        this.hideOverlay();
        if (typeof navigateToScreen === "function") navigateToScreen("aac");
      });
      this.ui.callSendMessage.addEventListener("click", () => {
        this.hideOverlay();
        if (typeof navigateToScreen === "function") navigateToScreen("aac");
      });
      this.ui.finishFirst.addEventListener("click", () => this.acknowledgeBusyCall());
      this.ui.oneMinute.addEventListener("click", () => this.sendOneMinuteMessage());
      this.ui.switchCall.addEventListener("click", () => this.switchToDeferredCall());
      this.ui.callbackButton.addEventListener("click", () => this.callBackDeferredChild());
      this.ui.helpDismiss.addEventListener("click", () => this.dismissHelpNotice());
      this.ui.childActiveCancel.addEventListener("click", () => this.cancelOutgoing());
      const helpButton = document.getElementById("child-call-help-button");
      helpButton?.addEventListener("click", () => this.sendHelpRequest());
      window.addEventListener("storage", event => {
        if (this.role !== "caregiver" ||
            (event.key && !event.key.startsWith(`${storageKey(STORAGE_KEYS.ACTIVITY)}:`))) return;
        this.renderPersistentHelpNotice();
      });
      this.ui.backup.addEventListener("click", () => this.openBackupRoom());
      const whyButton = document.getElementById("location-sharing-why");
      const whyDialog = document.getElementById("location-sharing-explanation");
      const closeWhyButton = document.getElementById("location-sharing-explanation-close");
      whyButton?.addEventListener("click", () => whyDialog?.showModal());
      closeWhyButton?.addEventListener("click", () => whyDialog?.close());
      window.addEventListener("pagehide", () => this.cleanup(true));
      window.addEventListener("beforeunload", () => this.cleanup(true));
      window.addEventListener("pageshow", event => {
        if (!event.persisted) return;
        this.closingLocally = false;
        this.peerRetryCount = 0;
        this.registerPeer(false);
      });
      window.addEventListener("storage", event => {
        if (this.role !== "child" ||
            !["autisense_child_family_code", "autisense_child_id"].includes(event.key)) return;
        if (linkedFamilyCode() !== this.familyCode || pairedChildId() !== this.childId) {
          this.stopChildLocationSharing();
          const connection = this.currentLocationControlConnection;
          this.currentLocationControlConnection = null;
          if (connection) connection.close();
        }
      });
    }

    registerPeer(isRetry) {
      if (typeof window.Peer !== "function") {
        this.setStatus("The call service could not load. Check your internet connection.");
        return;
      }
      try {
        this.peer = new window.Peer(this.peerId, PEER_OPTIONS);
      } catch (error) {
        console.warn("[AutiSense Calls] Could not start the call service:", error);
        this.setStatus("The call service is unavailable right now. Please try again.");
        return;
      }

      const peer = this.peer;
      const isCurrentPeer = () => this.peer === peer && !peer.destroyed;
      peer.on("open", () => {
        if (!isCurrentPeer()) return;
        console.log(`Peer ready: ${this.peerId}`);
        this.logLocationDebug("Location peer ready");
        this.peerRetryCount = 0;
        this.updateDebugLine();
        if (this.callState === "active") {
          this.setStatus("Connected");
          this.ui.status.textContent = "Connected";
        } else {
          this.setStatus("Ready for an internet call.");
        }
        document.querySelectorAll("[data-call-type]").forEach(button => {
          button.disabled = this.role === "caregiver" && !this.childId;
        });
        if (this.role === "caregiver") this.connectLocationData();
      });
      peer.on("call", call => {
        if (isCurrentPeer()) this.receiveCall(call);
        else call.close();
      });
      peer.on("connection", connection => {
        if (!isCurrentPeer()) {
          connection.close();
          return;
        }
        if (this.role === "child") this.receiveLocationConnection(connection);
        else this.receiveCallStatusConnection(connection);
      });
      peer.on("disconnected", () => {
        if (isCurrentPeer()) {
          this.updateDebugLine();
          this.reconnectPeer();
        }
      });
      peer.on("error", error => {
        if (!isCurrentPeer()) return;
        console.warn(`PeerJS error: ${error.type || "unknown"}`, error);
        console.warn("[AutiSense Calls] Peer connection issue:", error);
        if (error.type === "unavailable-id") {
          if (!isRetry && this.peerRetryCount < 1) {
            this.peerRetryCount += 1;
            this.setStatus("Another call window is using this connection. Trying once more…");
            this.closePeerConnections(peer);
            this.peer = null;
            peer.destroy();
            this.updateDebugLine();
            this.peerRetryTimer = window.setTimeout(() => {
              this.peerRetryTimer = null;
              this.registerPeer(true);
            }, 2000);
          } else {
            this.peer = null;
            peer.destroy();
            this.setStatus("This call connection is already in use. Close the other AutiSense view and reload this page.");
          }
          return;
        }
        if (error.type === "peer-unavailable") {
          if (this.role === "caregiver" && this.callState === "idle" &&
              this.locationDataConnection && this.isLocationSharingEnabled(this.childId)) {
            const connection = this.locationDataConnection;
            window.clearTimeout(this.locationConnectTimeout);
            this.locationConnectTimeout = null;
            this.locationDataConnection = null;
            connection.close();
            this.scheduleLocationReconnect(this.childId);
            return;
          }
          if (!this.retryOutgoingCall()) this.handleCallFailure(this.offlineMessage());
        } else if (this.callState !== "idle") {
          this.handleCallFailure("Connection lost. Please try again.");
        }
      });
    }

    reconnectPeer() {
      if (!this.peer || this.peer.destroyed) return;
      this.setStatus("Reconnecting…");
      if (this.callState === "active") this.ui.status.textContent = "Reconnecting…";
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = window.setTimeout(() => {
        if (!this.peer || this.peer.destroyed || this.peer.open) return;
        try {
          this.peer.reconnect();
          this.updateDebugLine();
        } catch (error) {
          console.warn("[AutiSense Calls] Could not reconnect to the call service:", error);
          this.reconnectPeer();
        }
      }, 2000);
    }

    async acquireMedia(wantsVideo) {
      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
        throw new Error("This browser cannot access a microphone. Try a current browser on HTTPS or localhost.");
      }
      if (!wantsVideo) {
        return {
          stream: await navigator.mediaDevices.getUserMedia({ audio: true, video: false }),
          notice: ""
        };
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
        if (stream.getVideoTracks().length) return { stream, notice: "" };
        stream.getTracks().forEach(track => track.stop());
      } catch (error) {
        console.warn("[AutiSense Calls] Video permission/device unavailable; trying audio:", error);
      }
      try {
        return {
          stream: await navigator.mediaDevices.getUserMedia({ audio: true, video: false }),
          notice: "Camera unavailable or permission denied. Continuing with voice only."
        };
      } catch (error) {
        if (error.name === "NotAllowedError" || error.name === "PermissionDeniedError") {
          throw new Error("Microphone permission was denied. Allow microphone access to call.");
        }
        throw new Error("No microphone was found. Check your device and try again.");
      }
    }

    async startOutgoing(type, childId = this.childId) {
      if (!["audio", "video"].includes(type) || this.callState !== "idle") return;
      if (this.role === "caregiver" && !childId) {
        this.setStatus("Select a child profile before calling.");
        return;
      }
      if (!this.peer || !this.peer.open) {
        this.setStatus("The call service is reconnecting. Please wait a moment and try again.");
        return;
      }
      this.callType = type;
      this.outgoingChildId = childId;
      this.outgoingRemotePeerId = this.role === "caregiver"
        ? this.childPeerId(childId)
        : this.remotePeerId;
      this.peerUnavailableRetryCount = 0;
      this.callDirection = "outgoing";
      this.callState = "outgoing";
      this.callBusy = false;
      this.connected = false;
      this.closingLocally = false;
      this.missedCallLogged = false;
      this.ui.childActiveCancel.hidden = this.role !== "child";
      this.render("outgoing", type === "video"
        ? "Video call. Your camera and microphone are used only during this call."
        : "Voice call. Your microphone is used only during this call.");
      if (this.role === "caregiver") {
        const child = getChildren().find(item => (item.childId || item.id) === this.outgoingChildId);
        this.ui.title.textContent = `Calling ${child && child.name ? child.name : "your child"}…`;
      }
      this.setStatus(this.role === "child" ? "Calling your grown-up…" : "Calling your child…");

      try {
        if (this.role === "child") this.connectChildStatusChannel("call:request");
        const media = await this.acquireMedia(type === "video");
        if (this.callState !== "outgoing") {
          media.stream.getTracks().forEach(track => track.stop());
          return;
        }
        this.localStream = media.stream;
        this.callType = media.stream.getVideoTracks().length ? type : "audio";
        if (media.notice) {
          this.ui.detail.textContent = media.notice;
          this.ui.status.textContent = media.notice;
        }
        this.attachLocalStream();
        this.placeOutgoingCall();
        this.startCallTimeout();
      } catch (error) {
        const message = error instanceof Error ? error.message : "The call could not start. Please try again.";
        this.finishCall(message, { countFailure: false, showEnded: true });
      }
    }

    offlineMessage() {
      return this.role === "child"
        ? "Your grown-up is not online right now."
        : "Your child is not online right now.";
    }

    placeOutgoingCall() {
      if (this.callState !== "outgoing" || !this.peer || !this.peer.open || !this.localStream) {
        this.handleCallFailure(this.offlineMessage());
        return;
      }
      const targetPeerId = this.outgoingRemotePeerId || this.remotePeerId;
      if (!targetPeerId) {
        this.handleCallFailure("Select a child profile before calling.");
        return;
      }
      console.log(`Calling: ${targetPeerId}`);
      const call = this.peer.call(targetPeerId, this.localStream, {
        metadata: { callType: this.callType, childId: this.outgoingChildId || this.childId }
      });
      if (!call) {
        if (!this.retryOutgoingCall()) this.handleCallFailure(this.offlineMessage());
        return;
      }
      this.currentCall = call;
      this.attachCallEvents(call);
    }

    retryOutgoingCall() {
      if (this.retryCallTimer) return true;
      if (this.callState !== "outgoing" || this.connected || this.peerUnavailableRetryCount >= 1) {
        return false;
      }
      this.peerUnavailableRetryCount += 1;
      const oldCall = this.currentCall;
      this.currentCall = null;
      if (oldCall) oldCall.close();
      this.closePeerConnections(this.peer, this.outgoingRemotePeerId || this.remotePeerId);
      this.setStatus("Call connection unavailable. Trying once more…");
      this.ui.status.textContent = "Trying the connection once more…";
      this.retryCallTimer = window.setTimeout(() => {
        this.retryCallTimer = null;
        if (this.callState === "outgoing") this.placeOutgoingCall();
      }, 1200);
      return true;
    }

    receiveCall(call) {
      if (this.role === "caregiver") {
        const childPeerPrefix = `autisense-${this.familyCode}-child-`;
        const peerChildId = typeof call.peer === "string" && call.peer.startsWith(childPeerPrefix)
          ? call.peer.slice(childPeerPrefix.length)
          : "";
        const metadataChildId = call.metadata && typeof call.metadata.childId === "string"
          ? call.metadata.childId
          : "";
        const callerChildId = peerChildId || metadataChildId;
        const knownChild = typeof getChildren === "function" && getChildren().some(child =>
          (child.childId || child.id) === callerChildId
        );
        if (!knownChild) {
          call.close();
          this.setStatus("This child device is not paired to a saved profile. Pair it again from the active child's settings.");
          return;
        }
      }
      const childPeerPrefix = `autisense-${this.familyCode}-child-`;
      const peerChildId = typeof call.peer === "string" && call.peer.startsWith(childPeerPrefix)
        ? call.peer.slice(childPeerPrefix.length)
        : "";
      const metadataChildId = call.metadata && typeof call.metadata.childId === "string"
        ? call.metadata.childId
        : "";
      const callerChildId = this.role === "caregiver"
        ? peerChildId || metadataChildId
        : this.childId;
      if (this.role === "caregiver" && this.callState === "active") {
        const child = getChildren().find(item =>
          (item.childId || item.id) === callerChildId
        );
        const deferred = {
          call,
          childId: callerChildId,
          childName: child && child.name ? child.name : "Your child",
          callType: call.metadata && call.metadata.callType === "video" ? "video" : "audio",
          activityLogged: false,
          closed: false,
          cancelled: false
        };
        this.deferredIncomingCall = deferred;
        this.showBusyCallBanner(deferred);
        this.playSoftSingleRing();
        call.on("close", () => {
          if (this.deferredIncomingCall !== deferred) return;
          deferred.closed = true;
          if (!deferred.cancelled) {
            this.recordDeferredCallActivity(deferred);
            if (this.callState === "idle") this.showCallbackBanner(deferred);
          }
        });
        return;
      }
      if (this.callState !== "idle") {
        call.close();
        return;
      }
      this.currentCall = call;
      this.incomingCall = call;
      this.incomingChildId = this.role === "caregiver"
        ? callerChildId
        : this.childId;
      this.callType = call.metadata && call.metadata.callType === "video" ? "video" : "audio";
      this.callDirection = "incoming";
      this.callState = "incoming";
      this.connected = false;
      this.missedCallLogged = false;
      const children = typeof getChildren === "function" ? getChildren() : [];
      const callingChild = children.find(child =>
        (child.childId || child.id) === this.incomingChildId
      );
      const callerName = this.role === "caregiver"
        ? `${callingChild && callingChild.name ? callingChild.name : "Your child"} is calling`
        : "Your grown-up is calling";
      this.render("incoming", `${callerName} · ${this.callType === "video" ? "Video call" : "Voice call"}`);
      this.ui.answer.textContent = this.role === "caregiver" ? "Accept" : "Answer";
      this.ui.decline.textContent = this.role === "caregiver" ? "Decline" : "Not now";
      this.ui.answer.hidden = false;
      this.ui.decline.hidden = false;
      this.setStatus("Answer when you are ready.");
      if (this.role === "caregiver") {
        this.startRingtone();
        this.showBackgroundNotification(callerName);
      }
      this.startCallTimeout();
      this.attachCallEvents(call);
    }

    showBusyCallBanner(deferred) {
      this.ui.callbackBanner.hidden = true;
      this.ui.finishFirst.disabled = false;
      this.ui.oneMinute.disabled = false;
      this.ui.busyMessage.textContent = `${deferred.childName} is calling`;
      this.ui.switchCall.textContent = `Switch to ${deferred.childName}`;
      this.ui.busyBanner.hidden = false;
    }

    playSoftSingleRing() {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const context = new AudioContext();
        context.resume().then(() => {
          if (context.state === "closed") return;
          const oscillator = context.createOscillator();
          const gain = context.createGain();
          oscillator.type = "sine";
          oscillator.frequency.value = 520;
          gain.gain.setValueAtTime(0.0001, context.currentTime);
          gain.gain.linearRampToValueAtTime(0.018, context.currentTime + 0.05);
          gain.gain.linearRampToValueAtTime(0.0001, context.currentTime + 0.38);
          oscillator.connect(gain);
          gain.connect(context.destination);
          oscillator.start();
          oscillator.stop(context.currentTime + 0.4);
          oscillator.addEventListener("ended", () => {
            context.close().catch(error => {
              console.warn("[AutiSense Calls] Could not close the soft call alert tone:", error);
            });
          });
        }).catch(error => {
          console.warn("[AutiSense Calls] Could not start the soft call alert tone:", error);
          context.close().catch(closeError => {
            console.warn("[AutiSense Calls] Could not close the soft call alert tone:", closeError);
          });
        });
      } catch (error) {
        console.warn("[AutiSense Calls] Could not play the soft call alert tone:", error);
      }
    }

    acknowledgeBusyCall() {
      const deferred = this.deferredIncomingCall;
      if (!deferred) return;
      this.sendBusyReassurance(deferred);
      this.recordDeferredCallActivity(deferred);
      this.ui.busyMessage.textContent = `${deferred.childName} is waiting while you finish this call.`;
      this.ui.finishFirst.disabled = true;
    }

    sendBusyReassurance(deferred) {
      this.sendCallStatusToChild(deferred.childId, {
        type: "call:busy",
        childId: deferred.childId
      });
    }

    sendOneMinuteMessage() {
      const deferred = this.deferredIncomingCall;
      if (!deferred) return;
      const message = "Your grown-up will be with you in one minute.";
      const sent = this.sendCallStatusToChild(deferred.childId, {
        type: "call:message",
        childId: deferred.childId,
        message
      });
      if (!sent) {
        this.ui.busyMessage.textContent = `Could not send the message to ${deferred.childName}. Please try again.`;
        return;
      }
      if (typeof sendChildMessage === "function" &&
          !sendChildMessage(deferred.childId, message, "💛")) {
        console.warn("[AutiSense Calls] Could not save the one-minute message.");
      }
      this.recordDeferredCallActivity(deferred);
      this.ui.busyMessage.textContent = `Sent to ${deferred.childName}: "${message}"`;
      this.ui.oneMinute.disabled = true;
      if (typeof renderAllCaregiverViews === "function") renderAllCaregiverViews();
    }

    recordDeferredCallActivity(deferred) {
      if (!deferred || deferred.activityLogged) return;
      deferred.activityLogged = true;
      if (typeof logActivity !== "function" ||
          !logActivity("call", {
            action: "deferred-call",
            direction: "incoming",
            callType: deferred.callType
          }, deferred.childId)) {
        console.warn("[AutiSense Calls] Could not log the deferred call.");
        deferred.activityLogged = false;
      }
      if (typeof renderAllCaregiverViews === "function") renderAllCaregiverViews();
    }

    switchToDeferredCall() {
      const deferred = this.deferredIncomingCall;
      if (!deferred || !window.confirm(`End the current call and switch to ${deferred.childName}?`)) return;
      this.deferredIncomingCall = null;
      this.ui.busyBanner.hidden = true;
      this.recordDeferredCallActivity(deferred);
      this.switchingToDeferred = true;
      this.finishCall("Switching calls…", { countFailure: false, showEnded: false });
      this.switchingToDeferred = false;
      if (deferred.closed) {
        this.callBackDeferredChild(deferred);
        return;
      }
      this.currentCall = deferred.call;
      this.incomingCall = deferred.call;
      this.incomingChildId = deferred.childId;
      this.callType = deferred.callType;
      this.callDirection = "incoming";
      this.callState = "incoming";
      this.connected = false;
      this.missedCallLogged = false;
      this.render("incoming", `${deferred.childName} · ${this.callType === "video" ? "Video call" : "Voice call"}`);
      this.ui.answer.textContent = "Accept";
      this.ui.decline.textContent = "Decline";
      this.attachCallEvents(deferred.call);
      this.answerIncoming();
    }

    showCallbackBanner(deferred) {
      if (!deferred) return;
      this.ui.busyBanner.hidden = true;
      this.ui.callbackMessage.textContent = `${deferred.childName} called while you were busy. Call back?`;
      this.ui.callbackBanner.hidden = false;
      this.callbackRequest = deferred;
    }

    callBackDeferredChild(deferred = this.callbackRequest || this.deferredIncomingCall) {
      if (!deferred) return;
      this.ui.callbackBanner.hidden = true;
      this.ui.busyBanner.hidden = true;
      this.callbackRequest = null;
      if (this.deferredIncomingCall === deferred) this.deferredIncomingCall = null;
      if (deferred.call && !deferred.closed) deferred.call.close();
      if (this.callState === "ended") this.callState = "idle";
      this.startOutgoing("audio", deferred.childId);
    }

    async answerIncoming() {
      if (!this.incomingCall || this.callState !== "incoming") return;
      const incomingCall = this.incomingCall;
      this.stopRingtone();
      this.setStatus("Connecting…");
      try {
        const media = await this.acquireMedia(this.callType === "video");
        if (this.callState !== "incoming" || this.incomingCall !== incomingCall) {
          media.stream.getTracks().forEach(track => track.stop());
          return;
        }
        this.localStream = media.stream;
        this.attachLocalStream();
        if (media.notice) {
          this.ui.detail.textContent = media.notice;
          this.ui.status.textContent = media.notice;
        }
        incomingCall.answer(media.stream);
        this.callState = "active";
        this.ui.incomingActions.hidden = true;
        this.ui.breathing.hidden = true;
        this.ui.controls.hidden = false;
        this.ui.outgoingActions.hidden = true;
        if (!media.notice) this.ui.status.textContent = "Connecting…";
      } catch (error) {
        const message = error instanceof Error ? error.message : "The call could not connect.";
        this.finishCall(message, { countFailure: false, showEnded: true });
      }
    }

    declineIncoming() {
      if (!this.incomingCall) return;
      this.stopRingtone();
      this.finishCall("Call declined.", { countFailure: false, showEnded: false });
    }

    attachCallEvents(call) {
      call.on("stream", stream => {
        if (this.currentCall !== call) return;
        this.connected = true;
        this.failedCalls = 0;
        this.callState = "active";
        window.clearTimeout(this.callTimer);
        this.ui.breathing.hidden = true;
        this.ui.incomingActions.hidden = true;
        this.ui.outgoingActions.hidden = true;
        this.ui.endedActions.hidden = true;
        this.ui.controls.hidden = false;
        this.ui.childActiveCancel.hidden = true;
        this.ui.status.textContent = "Connected";
        this.attachRemoteStream(stream);
        this.updateBackupControls();
      });
      call.on("close", () => {
        if (this.closingLocally || this.currentCall !== call) return;
        const wasConnected = this.connected;
        if (!wasConnected && this.role === "caregiver") this.recordMissedCall();
        this.finishCall(
          wasConnected ? "Call ended." : "The call did not connect. Please try again.",
          { countFailure: !wasConnected, showEnded: !wasConnected }
        );
      });
      call.on("error", error => {
        if (this.currentCall !== call) return;
        console.warn(`PeerJS error: ${error.type || "unknown"}`, error);
        console.warn("[AutiSense Calls] Call connection failed:", error);
        if (error.type === "peer-unavailable" && this.retryOutgoingCall()) return;
        const message = error.type === "peer-unavailable"
          ? this.offlineMessage()
          : "Connection lost. Please try again.";
        if (this.role === "caregiver" && !this.connected) this.recordMissedCall();
        this.handleCallFailure(message);
      });
    }

    attachLocalStream() {
      if (!this.localStream) return;
      const videoTracks = this.localStream.getVideoTracks();
      this.cameraEnabled = videoTracks.some(track => track.enabled);
      this.ui.localVideo.srcObject = this.localStream;
      this.ui.localVideo.hidden = videoTracks.length === 0;
      this.ui.camera.hidden = videoTracks.length === 0;
      this.ui.mute.textContent = this.muted ? "🎙️ Unmute" : "🎙️ Mute";
      this.ui.camera.textContent = this.cameraEnabled ? "📷 Camera off" : "📷 Camera on";
    }

    attachRemoteStream(stream) {
      const hasVideo = stream.getVideoTracks().length > 0;
      this.ui.remoteVideo.hidden = !hasVideo;
      this.ui.remoteAudio.hidden = hasVideo;
      this.ui.stage.hidden = false;
      if (!hasVideo && this.callType === "video") {
        this.ui.detail.textContent = "Camera unavailable or permission denied. Continuing with voice only.";
      }
      const mediaElement = hasVideo ? this.ui.remoteVideo : this.ui.remoteAudio;
      mediaElement.srcObject = stream;
      const playResult = mediaElement.play();
      if (playResult && typeof playResult.catch === "function") {
        playResult.catch(error => {
          console.warn("[AutiSense Calls] Remote media playback needs a user gesture:", error);
          this.ui.status.textContent = "Connected. Tap the video or audio controls if you cannot hear or see the call.";
        });
      }
    }

    toggleMute() {
      if (!this.localStream) return;
      this.muted = !this.muted;
      this.localStream.getAudioTracks().forEach(track => { track.enabled = !this.muted; });
      this.ui.mute.textContent = this.muted ? "🎙️ Unmute" : "🎙️ Mute";
    }

    toggleCamera() {
      if (!this.localStream || !this.localStream.getVideoTracks().length) {
        this.ui.status.textContent = "No camera is available for this call.";
        return;
      }
      this.cameraEnabled = !this.cameraEnabled;
      this.localStream.getVideoTracks().forEach(track => { track.enabled = this.cameraEnabled; });
      this.ui.camera.textContent = this.cameraEnabled ? "📷 Camera off" : "📷 Camera on";
      this.ui.localVideo.hidden = !this.cameraEnabled;
    }

    cancelOutgoing() {
      if (this.callState !== "outgoing") return;
      if (this.role === "child" && this.callStatusConnection) {
        this.sendCallStatus(this.callStatusConnection, {
          type: "call:cancel",
          childId: this.childId
        });
      }
      this.finishCall("Call cancelled.", { countFailure: false, showEnded: false });
    }

    hangUp() {
      this.finishCall("Call ended.", { countFailure: false, showEnded: false });
    }

    handleCallFailure(message) {
      if (this.callState === "idle" || this.callState === "ended") {
        this.setStatus(message);
        return;
      }
      if (this.role === "caregiver" && !this.connected) this.recordMissedCall();
      this.finishCall(message, { countFailure: true, showEnded: true });
    }

    finishCall(message, options) {
      const { countFailure, showEnded } = options;
      const deferredCallback = this.role === "caregiver" ? this.deferredIncomingCall : null;
      this.stopRingtone();
      window.clearTimeout(this.callTimer);
      window.clearTimeout(this.retryCallTimer);
      this.retryCallTimer = null;
      this.callTimer = null;
      this.closingLocally = true;
      const callToClose = this.currentCall;
      this.currentCall = null;
      this.incomingCall = null;
      if (callToClose) {
        try { callToClose.close(); } catch (error) {
          console.warn("[AutiSense Calls] Could not close the call connection:", error);
        }
      }
      this.releaseLocalMedia();
      this.connected = false;
      this.muted = false;
      this.cameraEnabled = false;
      if (countFailure) this.failedCalls += 1;
      this.updateBackupControls();
      this.ui.remoteVideo.srcObject = null;
      this.ui.localVideo.srcObject = null;
      this.ui.remoteAudio.srcObject = null;
      this.callState = showEnded ? "ended" : "idle";
      this.outgoingChildId = "";
      this.outgoingRemotePeerId = "";
      this.callBusy = false;
      this.ui.childActiveCancel.hidden = true;
      if (this.role === "child" && this.callStatusConnection) {
        this.callStatusConnection.close();
        this.callStatusConnection = null;
      }
      this.setStatus(message);

      if (showEnded) {
        this.render("ended", this.callType === "video" ? "Video call" : "Voice call");
        this.ui.status.textContent = message;
        this.ui.retry.hidden = false;
        this.ui.retry.textContent = "Try again";
        this.ui.sendMessage.hidden = this.role !== "child";
        this.ui.backup.hidden = this.failedCalls < 2;
        if (deferredCallback && !this.switchingToDeferred) {
          this.deferredIncomingCall = null;
          if (deferredCallback.call && !deferredCallback.closed) deferredCallback.call.close();
          this.recordDeferredCallActivity(deferredCallback);
          this.showCallbackBanner(deferredCallback);
        }
        return;
      }
      this.hideOverlay();
      this.setStatus(message);
      this.closingLocally = false;
      if (deferredCallback && !this.switchingToDeferred) {
        this.deferredIncomingCall = null;
        if (deferredCallback.call && !deferredCallback.closed) deferredCallback.call.close();
        this.recordDeferredCallActivity(deferredCallback);
        this.showCallbackBanner(deferredCallback);
      }
    }

    startCallTimeout() {
      window.clearTimeout(this.callTimer);
      this.callTimer = window.setTimeout(() => {
        if (this.callState === "idle" || this.callState === "active") return;
        if (this.role === "caregiver") this.recordMissedCall();
        if (this.role === "child" && this.callBusy) {
          this.finishCall("Your grown-up will come soon.", {
            countFailure: false,
            showEnded: false
          });
          return;
        }
        this.finishCall(
          this.role === "child" && this.callDirection === "outgoing"
            ? "They are busy. Try again, or use the message board."
            : "No answer yet. Try again later.",
          { countFailure: true, showEnded: true }
        );
      }, CALL_TIMEOUT_MS);
    }

    recordMissedCall() {
      if (this.role !== "caregiver" || this.callDirection !== "incoming" ||
          this.missedCallLogged || typeof logActivity !== "function") return;
      this.missedCallLogged = true;
      const child = typeof getChildren === "function"
        ? getChildren().find(item => (item.childId || item.id) === (this.incomingChildId || this.childId))
        : null;
      logActivity("call", {
        action: "missed-call",
        direction: this.callDirection,
        callType: this.callType
      }, this.incomingChildId || this.childId || (child && (child.childId || child.id)));
    }

    startRingtone() {
      this.stopRingtone();
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        this.ringContext = new AudioContext();
        const playTone = (startDelay) => {
          if (!this.ringContext || this.ringContext.state === "closed") return;
          const oscillator = this.ringContext.createOscillator();
          const gain = this.ringContext.createGain();
          oscillator.type = "sine";
          oscillator.frequency.value = 440;
          gain.gain.setValueAtTime(0.0001, this.ringContext.currentTime + startDelay);
          gain.gain.linearRampToValueAtTime(0.035, this.ringContext.currentTime + startDelay + 0.04);
          gain.gain.linearRampToValueAtTime(0.0001, this.ringContext.currentTime + startDelay + 0.22);
          oscillator.connect(gain);
          gain.connect(this.ringContext.destination);
          oscillator.start(this.ringContext.currentTime + startDelay);
          oscillator.stop(this.ringContext.currentTime + startDelay + 0.24);
        };
        const ring = () => {
          playTone(0);
          playTone(0.34);
        };
        this.ringContext.resume().catch(error => {
          console.warn("[AutiSense Calls] Could not start the soft ringtone:", error);
        });
        ring();
        this.ringTimer = window.setInterval(ring, 1900);
      } catch (error) {
        console.warn("[AutiSense Calls] Could not start the soft ringtone:", error);
      }
    }

    stopRingtone() {
      window.clearInterval(this.ringTimer);
      this.ringTimer = null;
      if (this.ringContext) {
        this.ringContext.close().catch(error => {
          console.warn("[AutiSense Calls] Could not stop the soft ringtone:", error);
        });
        this.ringContext = null;
      }
      if (this.notification) {
        this.notification.close();
        this.notification = null;
      }
    }

    showBackgroundNotification(message) {
      if (!document.hidden || typeof Notification === "undefined" ||
          Notification.permission !== "granted") return;
      try {
        this.notification = new Notification(message, {
          body: this.callType === "video" ? "Incoming video call" : "Incoming voice call",
          silent: true
        });
      } catch (error) {
        console.warn("[AutiSense Calls] Could not show an incoming-call notification:", error);
      }
    }

    render(mode, description) {
      this.ui.overlay.hidden = false;
      this.ui.detail.textContent = description;
      this.ui.incomingActions.hidden = mode !== "incoming";
      this.ui.outgoingActions.hidden = mode !== "outgoing";
      this.ui.controls.hidden = mode !== "active";
      this.ui.endedActions.hidden = mode !== "ended";
      this.ui.breathing.hidden = mode !== "outgoing";
      this.ui.stage.hidden = mode !== "active";
      this.ui.remoteVideo.hidden = true;
      this.ui.localVideo.hidden = true;
      this.ui.remoteAudio.hidden = true;
      this.ui.camera.hidden = true;
      this.ui.retry.hidden = true;
      this.ui.sendMessage.hidden = true;
      this.ui.callSendMessage.hidden = true;
      this.ui.backup.hidden = this.failedCalls < 2;
      if (mode === "outgoing") {
        this.ui.title.textContent = this.callBusy
          ? "Your grown-up knows you called and will come soon"
          : this.role === "child"
            ? "Calling your grown-up…"
            : "Calling your child…";
        this.ui.callSendMessage.hidden = this.role !== "child" || !this.callBusy;
        this.ui.sendMessage.hidden = this.role !== "child" || !this.callBusy;
      } else if (mode === "incoming") {
        this.ui.title.textContent = this.role === "child"
          ? "Your grown-up is calling"
          : (description.split(" · ")[0] || "Your child is calling");
      } else if (mode === "active") {
        this.ui.title.textContent = "You are on a call";
      } else {
        this.ui.title.textContent = "Call finished";
      }
      if (mode === "incoming") {
        this.ui.stage.hidden = true;
        this.ui.answer.hidden = false;
        this.ui.decline.hidden = false;
      } else {
        this.ui.answer.hidden = true;
        this.ui.decline.hidden = true;
      }
      if (mode === "outgoing") this.ui.status.textContent = "";
      this.ui.overlay.focus?.();
    }

    hideOverlay() {
      this.ui.overlay.hidden = true;
    }

    backupRoomUrl() {
      return `https://meet.jit.si/AutiSense-${this.familyCode}`;
    }

    openBackupRoom() {
      const url = this.backupRoomUrl();
      const opened = window.open(url, "_blank", "noopener,noreferrer");
      if (!opened) this.setStatus("Your browser blocked the new tab. Open this backup room: " + url);
    }

    updateBackupControls() {
      const show = this.failedCalls >= 2 && this.callState !== "active";
      document.querySelectorAll("[data-call-backup]").forEach(button => {
        button.hidden = !show;
      });
      this.ui.backup.hidden = !show;
      const backupRoom = document.getElementById("backup-video-room");
      if (backupRoom) backupRoom.value = this.familyCode ? this.backupRoomUrl() : "";
      const familyCodeField = document.getElementById("caregiver-family-code");
      if (familyCodeField) familyCodeField.value = this.familyCode;
      this.updateChildPairingLink(Boolean(this.unpairLinkActive));
    }

    updateChildPairingLink(unpair = false) {
      if (this.role !== "caregiver") return;
      this.unpairLinkActive = unpair;
      const linkField = document.getElementById("child-device-pairing-link");
      const qrElement = document.getElementById("child-device-pairing-qr");
      const status = document.getElementById("child-device-pairing-status");
      if (!linkField || !qrElement) return;

      const link = new URL("app.html", window.location.href);
      if (checkIsDemo()) link.searchParams.set("demo", "1");
      if (unpair) link.searchParams.set("unpair", "1");
      else if (this.childId) {
        link.searchParams.set("pair", this.familyCode);
        link.searchParams.set("child", this.childId);
      }
      linkField.value = link.toString();
      qrElement.replaceChildren();

      if (typeof window.QRCode !== "function") {
        if (status) status.textContent = "The QR code could not load. Copy the link instead.";
        return;
      }
      try {
        new window.QRCode(qrElement, {
          text: link.toString(),
          width: 180,
          height: 180,
          colorDark: "#24352b",
          colorLight: "#ffffff"
        });
        if (status) {
          status.textContent = unpair
            ? "Open this unpair link on the child's device to clear its saved pairing."
            : this.childId
              ? `Scan or copy this link to pair ${getActiveChild()?.name || "this child"}'s device.`
              : "Select a child profile before creating a pairing link.";
        }
      } catch (error) {
        console.warn("[AutiSense Calls] Could not generate the child-device QR code:", error);
        if (status) status.textContent = "The QR code could not be generated. Copy the link instead.";
      }
    }

    bindChildPairingControls() {
      if (this.role !== "caregiver") return;
      const copyButton = document.getElementById("copy-child-pairing-link");
      const unpairButton = document.getElementById("unpair-child-device");
      const linkField = document.getElementById("child-device-pairing-link");
      const status = document.getElementById("child-device-pairing-status");

      copyButton?.addEventListener("click", async () => {
        if (!linkField) return;
        try {
          await navigator.clipboard.writeText(linkField.value);
          if (status) status.textContent = "Link copied.";
        } catch (error) {
          console.warn("[AutiSense Calls] Could not copy the child-device link:", error);
          linkField.select();
          if (status) status.textContent = "Copy the selected link to share it with the child's device.";
        }
      });

      unpairButton?.addEventListener("click", () => {
        let pairedCode = "";
        try {
          pairedCode = localStorage.getItem("autisense_child_family_code") || "";
        } catch (error) {
          console.warn("[AutiSense Calls] Could not check this device's pairing:", error);
        }
        if (pairedCode === this.familyCode) {
          try {
            localStorage.removeItem("autisense_child_family_code");
            localStorage.removeItem("autisense_child_id");
            localStorage.setItem("autisense_device_unpaired", "1");
            if (status) status.textContent = "This device is unpaired. The child device must pair again before calling.";
            return;
          } catch (error) {
            console.warn("[AutiSense Calls] Could not clear this device's pairing:", error);
            if (status) status.textContent = "Pairing could not be cleared on this device. Check browser storage.";
            return;
          }
        }
        this.updateChildPairingLink(true);
      });
    }

    releaseLocalMedia() {
      if (!this.localStream) return;
      this.localStream.getTracks().forEach(track => track.stop());
      this.localStream = null;
    }

    cleanup(destroyPeer) {
      this.stopRingtone();
      window.clearTimeout(this.locationRetryTimer);
      window.clearTimeout(this.locationConnectTimeout);
      window.clearTimeout(this.locationAcknowledgementTimer);
      this.stopLocationSimulation();
      if (this.role === "child") this.stopChildLocationSharing();
      if (this.locationDataConnection) {
        this.locationDataConnection.close();
        this.locationDataConnection = null;
      }
      if (this.currentLocationControlConnection) {
        this.currentLocationControlConnection.close();
        this.currentLocationControlConnection = null;
      }
      if (this.callStatusConnection) {
        this.callStatusConnection.close();
        this.callStatusConnection = null;
      }
      this.callStatusConnections.forEach(connection => connection.close());
      this.callStatusConnections.clear();
      const deferredCall = this.deferredIncomingCall;
      this.deferredIncomingCall = null;
      if (deferredCall && deferredCall.call && !deferredCall.closed) {
        deferredCall.call.close();
      }
      this.callState = "idle";
      this.incomingCall = null;
      this.closingLocally = true;
      window.clearTimeout(this.callTimer);
      window.clearTimeout(this.peerRetryTimer);
      window.clearTimeout(this.reconnectTimer);
      const callToClose = this.currentCall;
      this.currentCall = null;
      if (callToClose) {
        try { callToClose.close(); } catch (error) {
          console.warn("[AutiSense Calls] Could not close the call on page exit:", error);
        }
        this.currentCall = null;
      }
      this.releaseLocalMedia();
      if (destroyPeer && this.peer && !this.peer.destroyed) {
        try { this.peer.destroy(); } catch (error) {
          console.warn("[AutiSense Calls] Could not close the peer on page exit:", error);
        }
      }
    }
  }

  async function initializeCalls() {
    const role = document.body.dataset.autisenseRole;
    if (role !== "child" && role !== "caregiver") return;

    const buttons = [...document.querySelectorAll("[data-call-type]")];
    buttons.forEach(button => { button.disabled = true; });
    if (role === "child" && linkedFamilyCode() && !pairedChildId()) {
      const activeChild = typeof getActiveChild === "function" ? getActiveChild() : null;
      const hasLocalProfile = typeof getChildren === "function" && getChildren().some(child =>
        activeChild && (child.childId || child.id) === (activeChild.childId || activeChild.id)
      );
      if (!hasLocalProfile) {
        buttons.forEach(button => { button.hidden = true; });
        const status = document.getElementById("child-call-status");
        if (status) status.textContent = "Ask your grown-up to pair this device with a child profile again.";
        return;
      }
    }
    const pairingResult = sessionStorage.getItem("autisense_pair_result");
    const resultOverlay = document.getElementById("child-pairing-result");
    if (role === "child" && pairingResult && resultOverlay) {
      const title = document.getElementById("child-pairing-result-title");
      const message = document.getElementById("child-pairing-result-message");
      const dismiss = document.getElementById("child-pairing-result-dismiss");
      if (title && message) {
      const sameAccountDevice = pairingResult === "paired" &&
        accountFamilyCode() === linkedFamilyCode() && Boolean(getAccount());
      title.textContent = pairingResult === "paired"
        ? (sameAccountDevice ? "Child device paired" : "Paired!") :
        pairingResult === "unpaired" ? "Unpaired" : "Setup could not be completed";
        message.textContent = pairingResult === "paired"
          ? "This device is ready to call your grown-up."
          : pairingResult === "unpaired"
            ? "Ask your grown-up to set this up before calling."
            : "This device could not save the pairing. Ask your grown-up for help.";
      }
      resultOverlay.hidden = false;
      dismiss?.addEventListener("click", () => {
        sessionStorage.removeItem("autisense_pair_result");
        resultOverlay.hidden = true;
      });
    }

    const familyCode = await resolveFamilyCode(role);
    if (!FAMILY_CODE_PATTERN.test(familyCode) && !(checkIsDemo() && familyCode === DEMO_FAMILY_CODE)) {
      if (role === "child") {
        buttons.forEach(button => { button.hidden = true; });
        const status = document.getElementById("child-call-status");
        if (status) status.textContent = "Ask your grown-up to set this up.";
      } else {
        const status = document.getElementById("caregiver-call-status");
        if (status) status.textContent = "Family call code is unavailable. Sign in again or use the demo.";
      }
      return;
    }

    const controller = new CallController(role, familyCode);
    window.autisenseCallController = controller;
    if (role === "child") buttons.forEach(button => { button.hidden = false; });
  }

  window.addEventListener("DOMContentLoaded", initializeCalls);
})();
