//=====================================================================================
// FETCH METHOD
// This function uses the fetch API to make a request to the server.
//=====================================================================================
function fetchMethod(url, callback, method = "GET", data = null, token = null) {

  
    const headers = {};
  
    if (data) {
      headers["Content-Type"] = "application/json";
    }
  
    if (token) {
      headers["Authorization"] = "Bearer " + token;
    }
  
    let options = {
      method: method.toUpperCase(),
      headers: headers,
    };
  
    if (method.toUpperCase() !== "GET" && data !== null) {
      options.body = JSON.stringify(data);
    }
  
    fetch(url, options)
      .then((response) => {
        if (response.status == 204) {
          callback(response.status, {});
        } else {
          response.json().then((responseData) => callback(response.status, responseData));
        }
      })
      .catch((error) => console.error(`Error from ${method} ${url}:`, error));
  }

function getPlanetEmoji(planetName) {
    if (!planetName) return "\u{1FA90}";
    const map = {
        "Mercury": "\u{1FA68}",
        "Venus": "\u{1F32B}\uFE0F",
        "Earth": "\u{1F30D}",
        "Mars": "\u{1F534}",
        "Jupiter": "\u{1F7E0}",
        "Saturn": "\u{1FA90}",
        "Uranus": "\u{1F976}",
        "Neptune": "\u{1F30A}"
    };
    return map[planetName] || "\u{1FA90}";
}

function getBadgeIcon(code) {
    const icons = {
        'CHALLENGE_CREATOR': '\u{1F6E0}\uFE0F',
        'FIRST_COMPLETION': '\u{1F3C1}',
        'FIRST_PLANET_UNLOCK': '\u{1F680}',
        'FIRST_COLONY_BUILT': '\u{1F3D7}\uFE0F',
        'COLONY_LEVEL_2': '\u{1F306}'
    };
    return icons[code] || '\u{1F3C6}';
}