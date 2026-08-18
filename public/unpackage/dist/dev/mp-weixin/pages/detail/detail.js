"use strict";
const common_vendor = require("../../common/vendor.js");
var API = "http://localhost:3000/api";
const _sfc_main = {
  data() {
    return {
      matchId: "",
      match: null,
      form: {
        name: "",
        grade: "",
        className: "",
        age: "",
        type: "单打"
      }
    };
  },
  computed: {
    statusText() {
      if (!this.match)
        return "";
      if (this.match.cancelled)
        return "已取消";
      var now = /* @__PURE__ */ new Date();
      var s = new Date(this.match.signupStart.replace(/-/g, "/"));
      var e = new Date(this.match.signupEnd.replace(/-/g, "/"));
      if (now < s)
        return "未开始";
      if (now <= e)
        return "报名中";
      return "已结束";
    },
    statusClass() {
      var st = this.statusText;
      if (st === "报名中")
        return "st-open";
      if (st === "已结束")
        return "st-closed";
      if (st === "已取消")
        return "st-cancelled";
      return "st-pending";
    }
  },
  onLoad(options) {
    this.matchId = options.id;
    common_vendor.index.__f__("log", "at pages/detail/detail.vue:117", "详情页收到参数:", options);
    this.loadDetail();
  },
  methods: {
    loadDetail() {
      var self = this;
      common_vendor.index.request({
        url: API + "/matches/" + this.matchId,
        success: function(res) {
          self.match = res.data;
        },
        fail: function() {
          common_vendor.index.showToast({ title: "加载失败", icon: "none" });
        }
      });
    },
    onTypePick(e) {
      this.form.type = e.detail.value == 0 ? "单打" : "团体";
    },
    doSignup() {
      var f = this.form;
      if (!f.name.trim()) {
        common_vendor.index.showToast({ title: "请填写姓名", icon: "none" });
        return;
      }
      if (!f.grade.trim()) {
        common_vendor.index.showToast({ title: "请填写年级", icon: "none" });
        return;
      }
      if (!f.className.trim()) {
        common_vendor.index.showToast({ title: "请填写班级", icon: "none" });
        return;
      }
      if (!f.age) {
        common_vendor.index.showToast({ title: "请填写年龄", icon: "none" });
        return;
      }
      var self = this;
      common_vendor.index.request({
        url: API + "/matches/" + this.matchId + "/register",
        method: "POST",
        header: { "Content-Type": "application/json" },
        data: {
          name: f.name,
          grade: f.grade,
          className: f.className,
          age: parseInt(f.age),
          type: f.type
        },
        success: function(res) {
          if (res.data.success) {
            common_vendor.index.showToast({ title: "报名成功！", icon: "success" });
            self.loadDetail();
            self.form = { name: "", grade: "", className: "", age: "", type: "单打" };
          } else {
            common_vendor.index.showToast({ title: res.data.error || "报名失败", icon: "none" });
          }
        },
        fail: function() {
          common_vendor.index.showToast({ title: "网络错误", icon: "none" });
        }
      });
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
      if (/\.(jpg|jpeg|png|gif|webp)$/.test(n))
        return "🖼️";
      return "📄";
    },
    downloadDoc(doc) {
      var url = "http://localhost:3000" + doc.url;
      common_vendor.index.downloadFile({
        url,
        success: function(res) {
          if (res.statusCode === 200) {
            common_vendor.index.openDocument({ filePath: res.tempFilePath, showMenu: true });
          }
        }
      });
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return common_vendor.e({
    a: $data.match
  }, $data.match ? common_vendor.e({
    b: common_vendor.t($data.match.title),
    c: common_vendor.t($options.statusText),
    d: common_vendor.n($options.statusClass),
    e: common_vendor.t($data.match.date),
    f: common_vendor.t($data.match.time),
    g: common_vendor.t($data.match.location),
    h: common_vendor.t($data.match.players || 0),
    i: common_vendor.t($data.match.maxPlayers),
    j: $options.statusText === "报名中" && !$data.match.cancelled
  }, $options.statusText === "报名中" && !$data.match.cancelled ? {
    k: $data.form.name,
    l: common_vendor.o(($event) => $data.form.name = $event.detail.value, "cb"),
    m: $data.form.grade,
    n: common_vendor.o(($event) => $data.form.grade = $event.detail.value, "96"),
    o: $data.form.className,
    p: common_vendor.o(($event) => $data.form.className = $event.detail.value, "c9"),
    q: $data.form.age,
    r: common_vendor.o(($event) => $data.form.age = $event.detail.value, "13"),
    s: common_vendor.t($data.form.type || "请选择"),
    t: ["单打", "团体"],
    v: common_vendor.o((...args) => $options.onTypePick && $options.onTypePick(...args), "49"),
    w: common_vendor.o((...args) => $options.doSignup && $options.doSignup(...args), "a0")
  } : $data.match.cancelled ? {
    y: common_vendor.t($data.match.cancelReason ? "：" + $data.match.cancelReason : "")
  } : $options.statusText === "未开始" ? {} : $options.statusText === "已结束" ? {} : {}, {
    x: $data.match.cancelled,
    z: $options.statusText === "未开始",
    A: $options.statusText === "已结束",
    B: $data.match.champion && !$data.match.cancelled
  }, $data.match.champion && !$data.match.cancelled ? {
    C: common_vendor.t($data.match.champion)
  } : {}, {
    D: $data.match.documents && $data.match.documents.length > 0
  }, $data.match.documents && $data.match.documents.length > 0 ? {
    E: common_vendor.f($data.match.documents, (doc, k0, i0) => {
      return {
        a: common_vendor.t($options.getFileIcon(doc)),
        b: common_vendor.t(doc.name),
        c: doc.id,
        d: common_vendor.o(($event) => $options.downloadDoc(doc), doc.id)
      };
    })
  } : {}) : {});
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-eca06f3c"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/detail/detail.js.map
