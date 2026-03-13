const SECURITY_KEY = "KLSDJFGOSDI4258";
const SERVER_IP = "88.198.1.9";

// Background script to handle API calls
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "fetchTargetInfo") {
    const apiUrl = `http://${SERVER_IP}:4000/targetInfo?user=${request.user}&token=${request.token}&securityKey=${SECURITY_KEY}&chain=${request.chain}`;

    fetch(apiUrl)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
      })
      .then((data) => {
        sendResponse(data);
      })
      .catch((error) => {
        console.error("Error fetching target info:", error.message);
        sendResponse({
          success: false,
          error: error.message,
        });
      });

    return true;
  }

  if (request.action === "getBlacklistTokens") {
    console.log("Fetching blacklist tokens");

    const apiUrl = `http://${SERVER_IP}:4000/getBlacklistTokens?securityKey=${SECURITY_KEY}`;

    fetch(apiUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
      })
      .then((data) => {
        sendResponse(data);
      })
      .catch((error) => {
        console.error("Error fetching blacklist tokens:", error.message);
        sendResponse({
          success: false,
          error: error.message,
        });
      });

    return true;
  }

  if (request.action === "getTargetDescription") {
    const chain = request.chain || "sol";
    const apiUrl = `http://${SERVER_IP}:4000/targetDescription?target=${request.target}&chain=${chain}&securityKey=${SECURITY_KEY}`;
    fetch(apiUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
      })
      .then((data) => {
        sendResponse(data);
      })
      .catch((error) => {
        console.error("Error fetching maker info:", error.message);
        sendResponse({
          success: false,
          error: error.message,
        });
      });

    return true;
  }

  if (request.action === "openConfig") {
    console.log("Opening config");

    const apiUrl = `http://${SERVER_IP}:4000/openTarget`;

    fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        target: request.target,
        user: request.user,
        securityKey: SECURITY_KEY,
        chain: request.chain,
      }),
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
      })
      .then((data) => {
        sendResponse(data);
      })
      .catch((error) => {
        console.error("Error opening config:", error.message);
        sendResponse({
          success: false,
          error: error.message,
        });
      });

    return true;
  }

  if (request.action === "deleteTarget") {
    console.log("Deleting target");

    const apiUrl = `http://${SERVER_IP}:4000/deleteTarget`;

    fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        target: request.target,
        user: request.user,
        securityKey: SECURITY_KEY,
        chain: request.chain,
      }),
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
      })
      .then((data) => {
        sendResponse(data);
      })
      .catch((error) => {
        console.error("Error deleting target:", error.message);
        sendResponse({
          success: false,
          error: error.message,
        });
      });

    return true;
  }

  if (request.action === "getGroupWallets") {
    const solApiUrl = `http://${SERVER_IP}:4000/teamWallets?securityKey=${SECURITY_KEY}&chain=sol`;
    const bscApiUrl = `http://${SERVER_IP}:4000/teamWallets?securityKey=${SECURITY_KEY}&chain=bsc`;

    Promise.all([
      fetch(solApiUrl, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      }).then((resp) =>
        resp.ok ? resp.json() : Promise.resolve({ data: null }),
      ),
      fetch(bscApiUrl, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      }).then((resp) =>
        resp.ok ? resp.json() : Promise.resolve({ data: null }),
      ),
    ])
      .then(([solData, bscData]) => {
        sendResponse({
          success: true,
          sol: solData,
          bsc: bscData,
        });
      })
      .catch((error) => {
        console.error("Error fetching group wallets:", error);
        sendResponse({
          success: false,
          error:
            error && error.message
              ? error.message
              : typeof error === "string"
                ? error
                : "Unknown error",
        });
      });

    return true;
  }
});
