"use strict";
const common_vendor = require("../common/vendor.js");
var BASE = "https://badminton-server-production-146f.up.railway.app/api";
function request(url, options) {
  options = options || {};
  return new Promise(function(resolve, reject) {
    common_vendor.index.request({
      url: BASE + url,
      method: options.method || "GET",
      data: options.data || {},
      header: options.header || {},
      success: function(res) {
        resolve(res.data);
      },
      fail: function(err) {
        reject(err);
      }
    });
  });
}
function getMatches() {
  return request("/matches");
}
function updateRounds(matchId, rounds, password) {
  return request("/admin/matches/" + matchId + "/rounds", {
    method: "PUT",
    data: { rounds },
    header: { "x-admin-password": password }
  });
}
function setChampion(matchId, champion, password) {
  return request("/admin/matches/" + matchId + "/champion", {
    method: "PUT",
    data: { champion },
    header: { "x-admin-password": password }
  });
}
exports.getMatches = getMatches;
exports.setChampion = setChampion;
exports.updateRounds = updateRounds;
//# sourceMappingURL=../../.sourcemap/mp-weixin/utils/api.js.map
