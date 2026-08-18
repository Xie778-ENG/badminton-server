"use strict";
const common_vendor = require("../../common/vendor.js");
const utils_api = require("../../utils/api.js");
var API = "http://localhost:3000/api";
const _sfc_main = {
  data() {
    return {
      matches: [],
      showAdmin: false,
      adminLoggedIn: false,
      adminPassword: "",
      adminLoginError: "",
      adminTab: "list",
      playerList: [],
      selectedMatchIdx: -1,
      fileMatchIdx: -1,
      matchNames: [],
      uploadCategory: "poster",
      uploading: false,
      createForm: {
        title: "",
        date: "",
        time: "",
        location: "",
        signupStart: "",
        signupEnd: "",
        maxPlayers: "32"
      }
    };
  },
  computed: {
    currentDocs() {
      if (this.fileMatchIdx < 0 || !this.matches[this.fileMatchIdx])
        return [];
      return this.matches[this.fileMatchIdx].documents || [];
    },
    getPosterDocs() {
      return this.currentDocs.filter(function(d) {
        return d.category === "poster";
      });
    },
    getPhotoDocs() {
      return this.currentDocs.filter(function(d) {
        return d.category === "photo";
      });
    },
    getDocumentDocs() {
      return this.currentDocs.filter(function(d) {
        return d.category === "document";
      });
    },
    getOtherDocs() {
      return this.currentDocs.filter(function(d) {
        return d.category !== "poster" && d.category !== "photo" && d.category !== "document";
      });
    }
  },
  onLoad() {
    this.loadMatches();
  },
  methods: {
    // ===== 首页 =====
    loadMatches() {
      var self = this;
      utils_api.getMatches().then(function(list) {
        self.matches = list;
        self.matchNames = list.map(function(m) {
          return m.title;
        });
      }).catch(function(e) {
        common_vendor.index.__f__("error", "at pages/index/index.vue:353", "加载失败", e);
      });
    },
    goDetail(match) {
      common_vendor.index.__f__("log", "at pages/index/index.vue:356", "点击赛事:", match.id, match.title);
      common_vendor.index.navigateTo({
        url: "/pages/detail/detail?id=" + match.id,
        fail: function(err) {
          common_vendor.index.__f__("error", "at pages/index/index.vue:360", "跳转失败:", err);
          common_vendor.index.showToast({ title: "跳转失败: " + (err.errMsg || ""), icon: "none", duration: 3e3 });
        }
      });
    },
    getMatchStatus(match) {
      if (match.cancelled)
        return "已取消";
      var now = /* @__PURE__ */ new Date();
      var s = new Date(match.signupStart.replace(/-/g, "/"));
      var e = new Date(match.signupEnd.replace(/-/g, "/"));
      if (now < s)
        return "未开始";
      if (now <= e)
        return "报名中";
      return "已结束";
    },
    getStatusClass(match) {
      if (match.cancelled)
        return "st-cancelled";
      var st = this.getMatchStatus(match);
      if (st === "报名中")
        return "st-open";
      if (st === "已结束")
        return "st-closed";
      return "st-pending";
    },
    // ===== 登录 =====
    doAdminLogin() {
      if (!this.adminPassword.trim()) {
        this.adminLoginError = "请输入密码";
        return;
      }
      var self = this;
      fetch(API + "/admin/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-password": this.adminPassword },
        body: JSON.stringify({ title: "__test__", date: "2099-01-01", time: "00:00", location: "test", signupStart: "2099-01-01 00:00", signupEnd: "2099-01-02 00:00", maxPlayers: 0 })
      }).then(function(r) {
        return r.json().then(function(d) {
          return { s: r.status, d };
        });
      }).then(function(res) {
        if (res.s === 401) {
          self.adminLoginError = "密码错误";
        } else {
          if (res.d && res.d.id) {
            fetch(API + "/admin/matches/" + res.d.id, { method: "DELETE", headers: { "x-admin-password": self.adminPassword } }).catch(function() {
            });
          }
          self.adminLoggedIn = true;
          self.adminLoginError = "";
          self.loadMatches();
        }
      }).catch(function() {
        self.adminLoginError = "无法连接服务器";
      });
    },
    doAdminLogout() {
      this.adminLoggedIn = false;
      this.adminPassword = "";
      this.showAdmin = false;
    },
    // ===== 轮次 =====
    setRoundStatus(match, idx, status) {
      match.rounds[idx].status = status;
      this.saveRounds(match);
    },
    saveRounds(match) {
      utils_api.updateRounds(match.id, match.rounds, this.adminPassword).then(function(res) {
        common_vendor.index.showToast({ title: res.success ? "已保存" : "失败", icon: res.success ? "success" : "none", duration: 1e3 });
      }).catch(function() {
        common_vendor.index.showToast({ title: "网络错误", icon: "none" });
      });
    },
    // ===== 冠军 =====
    saveChampion(match) {
      utils_api.setChampion(match.id, match.champion, this.adminPassword).then(function(res) {
        common_vendor.index.showToast({ title: res.success ? "冠军已更新" : "失败", icon: res.success ? "success" : "none" });
      }).catch(function() {
        common_vendor.index.showToast({ title: "网络错误", icon: "none" });
      });
    },
    // ===== 取消赛事 =====
    cancelMatch(match) {
      var self = this;
      common_vendor.index.showModal({
        title: "取消赛事",
        content: "确定要取消「" + match.title + "」吗？取消后用户将无法报名。",
        editable: true,
        placeholderText: "请输入取消原因（选填）",
        success: function(res) {
          if (res.confirm) {
            var reason = res.content || "赛事已取消";
            fetch(API + "/admin/matches/" + match.id + "/cancel", {
              method: "PUT",
              headers: { "Content-Type": "application/json", "x-admin-password": self.adminPassword },
              body: JSON.stringify({ reason })
            }).then(function(r) {
              return r.json();
            }).then(function(d) {
              if (d.success) {
                common_vendor.index.showToast({ title: "已取消", icon: "success" });
                self.loadMatches();
              } else {
                common_vendor.index.showToast({ title: d.error || "失败", icon: "none" });
              }
            }).catch(function() {
              common_vendor.index.showToast({ title: "网络错误", icon: "none" });
            });
          }
        }
      });
    },
    // ===== 恢复赛事 =====
    restoreMatch(match) {
      var self = this;
      common_vendor.index.showModal({
        title: "恢复赛事",
        content: "确定要恢复「" + match.title + "」吗？",
        success: function(res) {
          if (res.confirm) {
            fetch(API + "/admin/matches/" + match.id + "/restore", {
              method: "PUT",
              headers: { "x-admin-password": self.adminPassword }
            }).then(function(r) {
              return r.json();
            }).then(function(d) {
              if (d.success) {
                common_vendor.index.showToast({ title: "已恢复", icon: "success" });
                self.loadMatches();
              }
            }).catch(function() {
              common_vendor.index.showToast({ title: "网络错误", icon: "none" });
            });
          }
        }
      });
    },
    // ===== 删除赛事 =====
    deleteMatch(match) {
      var self = this;
      common_vendor.index.showModal({
        title: "删除赛事",
        content: "确定要永久删除「" + match.title + "」吗？此操作不可恢复！",
        success: function(res) {
          if (res.confirm) {
            fetch(API + "/admin/matches/" + match.id, {
              method: "DELETE",
              headers: { "x-admin-password": self.adminPassword }
            }).then(function(r) {
              return r.json();
            }).then(function(d) {
              if (d.success) {
                common_vendor.index.showToast({ title: "已删除", icon: "success" });
                self.loadMatches();
              }
            }).catch(function() {
              common_vendor.index.showToast({ title: "网络错误", icon: "none" });
            });
          }
        }
      });
    },
    // ===== 创建赛事 =====
    doCreateMatch() {
      var f = this.createForm;
      if (!f.title.trim()) {
        common_vendor.index.showToast({ title: "请填写名称", icon: "none" });
        return;
      }
      if (!f.date.trim()) {
        common_vendor.index.showToast({ title: "请填写日期", icon: "none" });
        return;
      }
      if (!f.location.trim()) {
        common_vendor.index.showToast({ title: "请填写地点", icon: "none" });
        return;
      }
      var self = this;
      fetch(API + "/admin/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-password": this.adminPassword },
        body: JSON.stringify({
          title: f.title,
          date: f.date,
          time: f.time || "8:00",
          location: f.location,
          signupStart: f.signupStart || f.date + " 08:00",
          signupEnd: f.signupEnd || f.date + " 18:00",
          maxPlayers: parseInt(f.maxPlayers) || 32
        })
      }).then(function(r) {
        return r.json();
      }).then(function(res) {
        if (res.success) {
          common_vendor.index.showToast({ title: "创建成功", icon: "success" });
          self.createForm = { title: "", date: "", time: "", location: "", signupStart: "", signupEnd: "", maxPlayers: "32" };
          self.adminTab = "list";
          self.loadMatches();
        } else {
          common_vendor.index.showToast({ title: res.error || "失败", icon: "none" });
        }
      }).catch(function() {
        common_vendor.index.showToast({ title: "网络错误", icon: "none" });
      });
    },
    // ===== 报名管理 =====
    switchToPlayers() {
      this.adminTab = "players";
    },
    onMatchPick(e) {
      this.selectedMatchIdx = parseInt(e.detail.value);
      this.loadPlayers();
    },
    viewPlayersOfMatch(match) {
      var idx = this.matches.findIndex(function(m) {
        return m.id === match.id;
      });
      this.selectedMatchIdx = idx;
      this.adminTab = "players";
      this.loadPlayers();
    },
    loadPlayers() {
      if (this.selectedMatchIdx < 0)
        return;
      var match = this.matches[this.selectedMatchIdx];
      if (!match)
        return;
      var self = this;
      fetch(API + "/matches/" + match.id).then(function(r) {
        return r.json();
      }).then(function(data) {
        self.playerList = (data.registeredPlayers || []).map(function(p, i) {
          return { id: p.id || i, name: p.name, grade: p.grade, className: p.className, age: p.age, type: p.type };
        });
      }).catch(function() {
        common_vendor.index.showToast({ title: "加载失败", icon: "none" });
      });
    },
    deletePlayer(player) {
      var self = this;
      common_vendor.index.showModal({
        title: "确认删除",
        content: "删除 " + player.name + " 的报名？",
        success: function(res) {
          if (res.confirm) {
            fetch(API + "/admin/players/" + player.id, { method: "DELETE", headers: { "x-admin-password": self.adminPassword } }).then(function(r) {
              return r.json();
            }).then(function(d) {
              if (d.success) {
                common_vendor.index.showToast({ title: "已删除", icon: "success" });
                self.loadPlayers();
                self.loadMatches();
              }
            }).catch(function() {
              common_vendor.index.showToast({ title: "失败", icon: "none" });
            });
          }
        }
      });
    },
    // ===== 文件管理 =====
    viewFilesOfMatch(match) {
      var idx = this.matches.findIndex(function(m) {
        return m.id === match.id;
      });
      this.fileMatchIdx = idx;
      this.adminTab = "files";
    },
    onFileMatchPick(e) {
      this.fileMatchIdx = parseInt(e.detail.value);
    },
    isImage(doc) {
      if (!doc)
        return false;
      var t = (doc.type || "").toLowerCase();
      var n = (doc.name || "").toLowerCase();
      return t.startsWith("image/") || /\.(jpg|jpeg|png|gif|webp|bmp)$/.test(n);
    },
    getFileIcon(doc) {
      var n = (doc.name || "").toLowerCase();
      if (/\.(doc|docx)$/.test(n))
        return "📝";
      if (/\.(xls|xlsx)$/.test(n))
        return "📊";
      if (/\.pdf$/.test(n))
        return "📕";
      if (/\.(ppt|pptx)$/.test(n))
        return "📙";
      if (this.isImage(doc))
        return "🖼️";
      return "📄";
    },
    formatSize(bytes) {
      if (!bytes)
        return "0 B";
      if (bytes < 1024)
        return bytes + " B";
      if (bytes < 1024 * 1024)
        return (bytes / 1024).toFixed(1) + " KB";
      return (bytes / 1024 / 1024).toFixed(1) + " MB";
    },
    // 选择并上传文件
    chooseAndUpload() {
      var self = this;
      if (this.fileMatchIdx < 0) {
        common_vendor.index.showToast({ title: "请先选择赛事", icon: "none" });
        return;
      }
      var match = this.matches[this.fileMatchIdx];
      if (!match)
        return;
      common_vendor.index.chooseImage({
        count: 9,
        success: function(res) {
          self.uploadFilesUni(match, res.tempFilePaths);
        }
      });
    },
    // H5 上传
    uploadFiles(match, fileList) {
      var self = this;
      this.uploading = true;
      var formData = new FormData();
      formData.append("category", this.uploadCategory);
      for (var i = 0; i < fileList.length; i++) {
        formData.append("files", fileList[i]);
      }
      fetch(API + "/admin/matches/" + match.id + "/upload", {
        method: "POST",
        headers: { "x-admin-password": this.adminPassword },
        body: formData
      }).then(function(r) {
        return r.json();
      }).then(function(d) {
        self.uploading = false;
        if (d.success) {
          common_vendor.index.showToast({ title: "上传成功(" + d.files.length + "个)", icon: "success" });
          self.loadMatches();
        } else {
          common_vendor.index.showToast({ title: d.error || "上传失败", icon: "none" });
        }
      }).catch(function() {
        self.uploading = false;
        common_vendor.index.showToast({ title: "网络错误", icon: "none" });
      });
    },
    // 非H5 上传
    uploadFilesUni(match, filePaths) {
      var self = this;
      this.uploading = true;
      var done = 0;
      var total = filePaths.length;
      for (var i = 0; i < filePaths.length; i++) {
        common_vendor.index.uploadFile({
          url: API + "/admin/matches/" + match.id + "/upload",
          filePath: filePaths[i],
          name: "files",
          formData: { category: this.uploadCategory },
          header: { "x-admin-password": this.adminPassword },
          success: function() {
            done++;
            if (done >= total) {
              self.uploading = false;
              common_vendor.index.showToast({ title: "上传成功", icon: "success" });
              self.loadMatches();
            }
          },
          fail: function() {
            done++;
            if (done >= total) {
              self.uploading = false;
              common_vendor.index.showToast({ title: "部分上传失败", icon: "none" });
              self.loadMatches();
            }
          }
        });
      }
    },
    // 预览图片
    previewImage(doc) {
      var urls = this.currentDocs.filter((function(d) {
        return this.isImage(d);
      }).bind(this)).map(function(d) {
        return "http://localhost:3000" + d.url;
      });
      var current = "http://localhost:3000" + doc.url;
      common_vendor.index.previewImage({ current, urls });
    },
    // 下载文件
    downloadFile(doc) {
      var url = "http://localhost:3000" + doc.url;
      common_vendor.index.downloadFile({
        url,
        success: function(res) {
          if (res.statusCode === 200) {
            common_vendor.index.openDocument({ filePath: res.tempFilePath, showMenu: true });
          }
        }
      });
    },
    // 删除文件
    deleteDoc(doc) {
      var self = this;
      var match = this.matches[this.fileMatchIdx];
      if (!match)
        return;
      common_vendor.index.showModal({
        title: "删除文件",
        content: "确定删除「" + doc.name + "」？",
        success: function(res) {
          if (res.confirm) {
            fetch(API + "/admin/matches/" + match.id + "/documents/" + doc.id, {
              method: "DELETE",
              headers: { "x-admin-password": self.adminPassword }
            }).then(function(r) {
              return r.json();
            }).then(function(d) {
              if (d.success) {
                common_vendor.index.showToast({ title: "已删除", icon: "success" });
                self.loadMatches();
              }
            }).catch(function() {
              common_vendor.index.showToast({ title: "失败", icon: "none" });
            });
          }
        }
      });
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return common_vendor.e({
    a: !$data.showAdmin
  }, !$data.showAdmin ? common_vendor.e({
    b: $data.matches.length === 0
  }, $data.matches.length === 0 ? {} : {}, {
    c: common_vendor.f($data.matches, (match, k0, i0) => {
      return common_vendor.e({
        a: common_vendor.t(match.title),
        b: common_vendor.t($options.getMatchStatus(match)),
        c: common_vendor.n($options.getStatusClass(match)),
        d: common_vendor.t(match.date),
        e: common_vendor.t(match.time),
        f: common_vendor.t(match.location),
        g: common_vendor.t(match.players || 0),
        h: common_vendor.t(match.maxPlayers),
        i: match.cancelled
      }, match.cancelled ? {
        j: common_vendor.t(match.cancelReason ? "：" + match.cancelReason : "")
      } : {}, {
        k: match.champion && !match.cancelled
      }, match.champion && !match.cancelled ? {
        l: common_vendor.t(match.champion)
      } : {}, {
        m: match.documents && match.documents.length > 0
      }, match.documents && match.documents.length > 0 ? {
        n: common_vendor.t(match.documents.length)
      } : {}, {
        o: match.id,
        p: common_vendor.o(($event) => $options.goDetail(match), match.id)
      });
    }),
    d: common_vendor.o(($event) => $data.showAdmin = true, "fb")
  }) : {}, {
    e: $data.showAdmin
  }, $data.showAdmin ? common_vendor.e({
    f: !$data.adminLoggedIn
  }, !$data.adminLoggedIn ? common_vendor.e({
    g: common_vendor.o((...args) => $options.doAdminLogin && $options.doAdminLogin(...args), "9c"),
    h: $data.adminPassword,
    i: common_vendor.o(($event) => $data.adminPassword = $event.detail.value, "d3"),
    j: common_vendor.o((...args) => $options.doAdminLogin && $options.doAdminLogin(...args), "dc"),
    k: $data.adminLoginError
  }, $data.adminLoginError ? {
    l: common_vendor.t($data.adminLoginError)
  } : {}, {
    m: common_vendor.o(($event) => $data.showAdmin = false, "c1")
  }) : {}, {
    n: $data.adminLoggedIn
  }, $data.adminLoggedIn ? common_vendor.e({
    o: common_vendor.o(($event) => $data.showAdmin = false, "22"),
    p: common_vendor.o((...args) => $options.doAdminLogout && $options.doAdminLogout(...args), "8b"),
    q: common_vendor.n($data.adminTab === "list" ? "admin-tab-active" : ""),
    r: common_vendor.o(($event) => $data.adminTab = "list", "2d"),
    s: common_vendor.n($data.adminTab === "create" ? "admin-tab-active" : ""),
    t: common_vendor.o(($event) => $data.adminTab = "create", "37"),
    v: common_vendor.n($data.adminTab === "players" ? "admin-tab-active" : ""),
    w: common_vendor.o((...args) => $options.switchToPlayers && $options.switchToPlayers(...args), "15"),
    x: common_vendor.n($data.adminTab === "files" ? "admin-tab-active" : ""),
    y: common_vendor.o(($event) => $data.adminTab = "files", "ab"),
    z: $data.adminTab === "list"
  }, $data.adminTab === "list" ? common_vendor.e({
    A: $data.matches.length === 0
  }, $data.matches.length === 0 ? {} : {}, {
    B: common_vendor.f($data.matches, (match, k0, i0) => {
      return common_vendor.e({
        a: common_vendor.t(match.title),
        b: common_vendor.t(match.cancelled ? "已取消" : $options.getMatchStatus(match)),
        c: common_vendor.n(match.cancelled ? "st-cancelled" : $options.getStatusClass(match)),
        d: common_vendor.t(match.date),
        e: common_vendor.t(match.time),
        f: common_vendor.t(match.location),
        g: common_vendor.t(match.players || 0),
        h: common_vendor.t(match.maxPlayers),
        i: match.cancelled
      }, match.cancelled ? {
        j: common_vendor.t(match.cancelReason || "未填写")
      } : {}, {
        k: !match.cancelled
      }, !match.cancelled ? {
        l: common_vendor.f(match.rounds || [], (round, rIdx, i1) => {
          return {
            a: common_vendor.t(round.name),
            b: common_vendor.n(round.status === "pending" ? "rbtn-on" : ""),
            c: common_vendor.o(($event) => $options.setRoundStatus(match, rIdx, "pending"), rIdx),
            d: common_vendor.n(round.status === "ongoing" ? "rbtn-on" : ""),
            e: common_vendor.o(($event) => $options.setRoundStatus(match, rIdx, "ongoing"), rIdx),
            f: common_vendor.n(round.status === "done" ? "rbtn-on" : ""),
            g: common_vendor.o(($event) => $options.setRoundStatus(match, rIdx, "done"), rIdx),
            h: common_vendor.o(($event) => $options.saveRounds(match), rIdx),
            i: round.result,
            j: common_vendor.o(($event) => round.result = $event.detail.value, rIdx),
            k: rIdx
          };
        })
      } : {}, {
        m: !match.cancelled
      }, !match.cancelled ? {
        n: match.champion,
        o: common_vendor.o(($event) => match.champion = $event.detail.value, "a" + match.id),
        p: common_vendor.o(($event) => $options.saveChampion(match), "a" + match.id)
      } : {}, {
        q: common_vendor.o(($event) => $options.viewPlayersOfMatch(match), "a" + match.id),
        r: common_vendor.t((match.documents || []).length),
        s: common_vendor.o(($event) => $options.viewFilesOfMatch(match), "a" + match.id),
        t: !match.cancelled
      }, !match.cancelled ? {
        v: common_vendor.o(($event) => $options.cancelMatch(match), "a" + match.id)
      } : {}, {
        w: match.cancelled
      }, match.cancelled ? {
        x: common_vendor.o(($event) => $options.restoreMatch(match), "a" + match.id)
      } : {}, {
        y: common_vendor.o(($event) => $options.deleteMatch(match), "a" + match.id),
        z: "a" + match.id
      });
    })
  }) : {}, {
    C: $data.adminTab === "create"
  }, $data.adminTab === "create" ? {
    D: $data.createForm.title,
    E: common_vendor.o(($event) => $data.createForm.title = $event.detail.value, "1e"),
    F: $data.createForm.date,
    G: common_vendor.o(($event) => $data.createForm.date = $event.detail.value, "2e"),
    H: $data.createForm.time,
    I: common_vendor.o(($event) => $data.createForm.time = $event.detail.value, "99"),
    J: $data.createForm.location,
    K: common_vendor.o(($event) => $data.createForm.location = $event.detail.value, "d5"),
    L: $data.createForm.signupStart,
    M: common_vendor.o(($event) => $data.createForm.signupStart = $event.detail.value, "ef"),
    N: $data.createForm.signupEnd,
    O: common_vendor.o(($event) => $data.createForm.signupEnd = $event.detail.value, "67"),
    P: $data.createForm.maxPlayers,
    Q: common_vendor.o(($event) => $data.createForm.maxPlayers = $event.detail.value, "89"),
    R: common_vendor.o((...args) => $options.doCreateMatch && $options.doCreateMatch(...args), "db")
  } : {}, {
    S: $data.adminTab === "players"
  }, $data.adminTab === "players" ? common_vendor.e({
    T: common_vendor.t($data.selectedMatchIdx >= 0 ? $data.matchNames[$data.selectedMatchIdx] : "请选择"),
    U: $data.matchNames,
    V: $data.selectedMatchIdx,
    W: common_vendor.o((...args) => $options.onMatchPick && $options.onMatchPick(...args), "66"),
    X: $data.selectedMatchIdx < 0
  }, $data.selectedMatchIdx < 0 ? {} : $data.playerList.length === 0 ? {} : {
    Z: common_vendor.t($data.playerList.length),
    aa: common_vendor.f($data.playerList, (p, k0, i0) => {
      return {
        a: common_vendor.t(p.name.charAt(0)),
        b: common_vendor.t(p.name),
        c: common_vendor.t(p.grade),
        d: common_vendor.t(p.className),
        e: common_vendor.t(p.age),
        f: common_vendor.t(p.type === "team" ? "团体" : "单打"),
        g: common_vendor.o(($event) => $options.deletePlayer(p), p.id),
        h: p.id
      };
    })
  }, {
    Y: $data.playerList.length === 0
  }) : {}, {
    ab: $data.adminTab === "files"
  }, $data.adminTab === "files" ? common_vendor.e({
    ac: common_vendor.t($data.fileMatchIdx >= 0 ? $data.matchNames[$data.fileMatchIdx] : "请选择"),
    ad: $data.matchNames,
    ae: $data.fileMatchIdx,
    af: common_vendor.o((...args) => $options.onFileMatchPick && $options.onFileMatchPick(...args), "a5"),
    ag: $data.fileMatchIdx < 0
  }, $data.fileMatchIdx < 0 ? {} : common_vendor.e({
    ah: common_vendor.n($data.uploadCategory === "poster" ? "cat-on" : ""),
    ai: common_vendor.o(($event) => $data.uploadCategory = "poster", "dd"),
    aj: common_vendor.n($data.uploadCategory === "photo" ? "cat-on" : ""),
    ak: common_vendor.o(($event) => $data.uploadCategory = "photo", "dc"),
    al: common_vendor.n($data.uploadCategory === "document" ? "cat-on" : ""),
    am: common_vendor.o(($event) => $data.uploadCategory = "document", "43"),
    an: common_vendor.n($data.uploadCategory === "other" ? "cat-on" : ""),
    ao: common_vendor.o(($event) => $data.uploadCategory = "other", "e3"),
    ap: common_vendor.o((...args) => $options.chooseAndUpload && $options.chooseAndUpload(...args), "d9"),
    aq: $data.uploading
  }, $data.uploading ? {} : {}, {
    ar: common_vendor.t($options.currentDocs.length),
    as: $options.getPosterDocs.length > 0
  }, $options.getPosterDocs.length > 0 ? {
    at: common_vendor.f($options.getPosterDocs, (doc, k0, i0) => {
      return common_vendor.e({
        a: $options.isImage(doc)
      }, $options.isImage(doc) ? {
        b: "https://badminton-server-production-146f.up.railway.app" + doc.url,
        c: common_vendor.o(($event) => $options.previewImage(doc), doc.id)
      } : {
        d: common_vendor.t($options.getFileIcon(doc))
      }, {
        e: common_vendor.t(doc.name),
        f: common_vendor.t($options.formatSize(doc.size)),
        g: common_vendor.o(($event) => $options.downloadFile(doc), doc.id),
        h: common_vendor.o(($event) => $options.deleteDoc(doc), doc.id),
        i: doc.id
      });
    })
  } : {}, {
    av: $options.getPhotoDocs.length > 0
  }, $options.getPhotoDocs.length > 0 ? {
    aw: common_vendor.f($options.getPhotoDocs, (doc, k0, i0) => {
      return {
        a: "http://localhost:3000" + doc.url,
        b: common_vendor.o(($event) => $options.previewImage(doc), doc.id),
        c: common_vendor.o(($event) => $options.deleteDoc(doc), doc.id),
        d: doc.id
      };
    })
  } : {}, {
    ax: $options.getDocumentDocs.length > 0
  }, $options.getDocumentDocs.length > 0 ? {
    ay: common_vendor.f($options.getDocumentDocs, (doc, k0, i0) => {
      return {
        a: common_vendor.t($options.getFileIcon(doc)),
        b: common_vendor.t(doc.name),
        c: common_vendor.t($options.formatSize(doc.size)),
        d: common_vendor.o(($event) => $options.downloadFile(doc), doc.id),
        e: common_vendor.o(($event) => $options.deleteDoc(doc), doc.id),
        f: doc.id
      };
    })
  } : {}, {
    az: $options.getOtherDocs.length > 0
  }, $options.getOtherDocs.length > 0 ? {
    aA: common_vendor.f($options.getOtherDocs, (doc, k0, i0) => {
      return {
        a: common_vendor.t($options.getFileIcon(doc)),
        b: common_vendor.t(doc.name),
        c: common_vendor.t($options.formatSize(doc.size)),
        d: common_vendor.o(($event) => $options.downloadFile(doc), doc.id),
        e: common_vendor.o(($event) => $options.deleteDoc(doc), doc.id),
        f: doc.id
      };
    })
  } : {}, {
    aB: $options.currentDocs.length === 0
  }, $options.currentDocs.length === 0 ? {} : {})) : {}) : {}) : {});
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-1cf27b2a"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/index/index.js.map
