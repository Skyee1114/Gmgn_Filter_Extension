const SECURITY_KEY = "KLSDJFGOSDI4258";
const SERVER_IP = "88.198.1.9";

const API_URLS = {
  getBlacklistTokens: `http://${SERVER_IP}:4000/getBlacklistTokens`,
  getTargetDescription: `http://${SERVER_IP}:4000/target`,
};

// Background script to handle API calls
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "getBlacklistTokens") {
    console.log("Fetching blacklist tokens");

    const apiUrl = `${API_URLS.getBlacklistTokens}?securityKey=${SECURITY_KEY}`;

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
    const apiUrl = `${API_URLS.getTargetDescription}?address=${request.target}&chain=${chain}&securityKey=${SECURITY_KEY}`;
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

});
