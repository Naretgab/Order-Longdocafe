/* LongDo Bar — isolated Capacitor FCM bridge.
   Kept separate so a Bluetooth/KeepAwake plugin error cannot disable push. */
(function () {
  "use strict";
  var C = window.Capacitor;
  if (!C || typeof C.isNativePlatform !== "function" || !C.isNativePlatform()) return;
  window.IS_NATIVE_APP = true;
  window.nativePush = { status: "initializing", token: "", init: init, keepFresh: keepFresh };
  var lastInit = 0, freshOn = false;
  var PN = null, listenersReady = false, pending = null;

  function errorText(e) {
    if (!e) return "ไม่ทราบสาเหตุ";
    return e.message || e.error || (typeof e === "string" ? e : JSON.stringify(e));
  }
  /* รักษา token ให้สดใหม่: ลงทะเบียนซ้ำเมื่อกลับมาเปิดแอปหลังพักนาน + ยืนยันว่าเครื่องยังใช้งานอยู่ทุก 5 นาที */
  function keepFresh(sb) {
    if (freshOn) return; freshOn = true;
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible" && Date.now() - lastInit > 10 * 60000) init(sb);
    });
    setInterval(function () {
      var tk = window.nativePush.token;
      if (!tk || document.visibilityState !== "visible") return;
      var now = new Date().toISOString();
      sb.from("staff_devices").update({ last_seen_at: now, is_active: true, last_error: null }).eq("token", tk)
        .then(function () {}, function () {});
    }, 5 * 60000);
  }
  async function init(sb) {
    lastInit = Date.now();
    try {
      if (!PN) {
        if (typeof C.registerPlugin === "function") PN = C.registerPlugin("PushNotifications");
        else if (C.Plugins && C.Plugins.PushNotifications) PN = C.Plugins.PushNotifications;
        else throw new Error("ไม่พบตัวเชื่อม PushNotifications: Capacitor registerPlugin และ Plugins registry ไม่พร้อม");
      }
      if (!PN || typeof PN.register !== "function") throw new Error("ไม่พบ PushNotifications Native Plugin ใน APK");

      if (!listenersReady) {
        listenersReady = true;
        await PN.addListener("registration", async function (t) {
          window.nativePush.token = t.value || "";
          try {
            var auth = await sb.auth.getUser();
            var uid = auth && auth.data && auth.data.user && auth.data.user.id;
            if (!uid) throw new Error("ไม่พบผู้ใช้ที่เข้าสู่ระบบ");
            var saved = await sb.from("staff_devices").upsert({
              token: t.value, user_id: uid, platform: "android",
              device_label: "LongDo Bar Android", updated_at: new Date().toISOString(),
              last_seen_at: new Date().toISOString(), is_active: true, last_error: null
            }, { onConflict: "token" });
            if (saved.error) throw saved.error;
            window.nativePush.status = "ok";
            if (pending) { pending("ok"); pending = null; }
          } catch (e) {
            window.nativePush.status = "บันทึก Token ไม่สำเร็จ: " + errorText(e);
            if (pending) { pending(window.nativePush.status); pending = null; }
          }
        });
        await PN.addListener("registrationError", function (e) {
          window.nativePush.status = "FCM Registration Error: " + errorText(e);
          if (pending) { pending(window.nativePush.status); pending = null; }
        });
      }

      var perm = await PN.checkPermissions();
      if (!perm || perm.receive !== "granted") perm = await PN.requestPermissions();
      if (!perm || perm.receive !== "granted") {
        window.nativePush.status = "ไม่ได้รับอนุญาตให้แจ้งเตือน Android";
        return window.nativePush.status;
      }
      try {
        await PN.createChannel({
          id: "orders_v2", name: "ออเดอร์ใหม่ (เสียงใหม่)", description: "แจ้งเตือนออเดอร์ LongDo",
          importance: 5, visibility: 1, sound: "alert", vibration: true, lights: true
        });
      } catch (e) { /* Channel v2 is intentionally new: Android freezes sound settings after channel creation. */ }

      var waiting = new Promise(function (resolve) {
        pending = resolve;
        setTimeout(function () {
          if (pending) {
            pending("หมดเวลารอ FCM Token — ตรวจ google-services.json และ Firebase package name");
            pending = null;
          }
        }, 20000);
      });
      window.nativePush.status = "กำลังลงทะเบียน FCM...";
      await PN.register();
      return await waiting;
    } catch (e) {
      window.nativePush.status = "Native FCM Error: " + errorText(e);
      return window.nativePush.status;
    }
  }
})();
