if (typeof Promise !== "undefined" && !Promise.prototype.finally) {
  Promise.prototype.finally = function(callback) {
    const promise = this.constructor;
    return this.then(
      (value) => promise.resolve(callback()).then(() => value),
      (reason) => promise.resolve(callback()).then(() => {
        throw reason;
      })
    );
  };
}
;
if (typeof uni !== "undefined" && uni && uni.requireGlobal) {
  const global2 = uni.requireGlobal();
  ArrayBuffer = global2.ArrayBuffer;
  Int8Array = global2.Int8Array;
  Uint8Array = global2.Uint8Array;
  Uint8ClampedArray = global2.Uint8ClampedArray;
  Int16Array = global2.Int16Array;
  Uint16Array = global2.Uint16Array;
  Int32Array = global2.Int32Array;
  Uint32Array = global2.Uint32Array;
  Float32Array = global2.Float32Array;
  Float64Array = global2.Float64Array;
  BigInt64Array = global2.BigInt64Array;
  BigUint64Array = global2.BigUint64Array;
}
;
if (uni.restoreGlobal) {
  uni.restoreGlobal(Vue, weex, plus, setTimeout, clearTimeout, setInterval, clearInterval);
}
(function(vue) {
  "use strict";
  const ON_SHOW = "onShow";
  const ON_HIDE = "onHide";
  const ON_LOAD = "onLoad";
  const ON_READY = "onReady";
  function requireNativePlugin(name) {
    return weex.requireModule(name);
  }
  function formatAppLog(type2, filename, ...args) {
    if (uni.__log__) {
      uni.__log__(type2, filename, ...args);
    } else {
      console[type2].apply(console, [...args, filename]);
    }
  }
  function resolveEasycom(component, easycom) {
    return typeof component === "string" ? easycom : component;
  }
  const createHook = (lifecycle) => (hook, target = vue.getCurrentInstance()) => {
    !vue.isInSSRComponentSetup && vue.injectHook(lifecycle, hook, target);
  };
  const onShow = /* @__PURE__ */ createHook(ON_SHOW);
  const onHide = /* @__PURE__ */ createHook(ON_HIDE);
  const onLoad = /* @__PURE__ */ createHook(ON_LOAD);
  const onReady = /* @__PURE__ */ createHook(ON_READY);
  var isVue2 = false;
  function set$1(target, key, val) {
    if (Array.isArray(target)) {
      target.length = Math.max(target.length, key);
      target.splice(key, 1, val);
      return val;
    }
    target[key] = val;
    return val;
  }
  function del(target, key) {
    if (Array.isArray(target)) {
      target.splice(key, 1);
      return;
    }
    delete target[key];
  }
  function getDevtoolsGlobalHook() {
    return getTarget().__VUE_DEVTOOLS_GLOBAL_HOOK__;
  }
  function getTarget() {
    return typeof navigator !== "undefined" && typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {};
  }
  const isProxyAvailable = typeof Proxy === "function";
  const HOOK_SETUP = "devtools-plugin:setup";
  const HOOK_PLUGIN_SETTINGS_SET = "plugin:settings:set";
  let supported;
  let perf;
  function isPerformanceSupported() {
    var _a;
    if (supported !== void 0) {
      return supported;
    }
    if (typeof window !== "undefined" && window.performance) {
      supported = true;
      perf = window.performance;
    } else if (typeof global !== "undefined" && ((_a = global.perf_hooks) === null || _a === void 0 ? void 0 : _a.performance)) {
      supported = true;
      perf = global.perf_hooks.performance;
    } else {
      supported = false;
    }
    return supported;
  }
  function now() {
    return isPerformanceSupported() ? perf.now() : Date.now();
  }
  class ApiProxy {
    constructor(plugin, hook) {
      this.target = null;
      this.targetQueue = [];
      this.onQueue = [];
      this.plugin = plugin;
      this.hook = hook;
      const defaultSettings = {};
      if (plugin.settings) {
        for (const id in plugin.settings) {
          const item = plugin.settings[id];
          defaultSettings[id] = item.defaultValue;
        }
      }
      const localSettingsSaveId = `__vue-devtools-plugin-settings__${plugin.id}`;
      let currentSettings = Object.assign({}, defaultSettings);
      try {
        const raw = localStorage.getItem(localSettingsSaveId);
        const data = JSON.parse(raw);
        Object.assign(currentSettings, data);
      } catch (e) {
      }
      this.fallbacks = {
        getSettings() {
          return currentSettings;
        },
        setSettings(value2) {
          try {
            localStorage.setItem(localSettingsSaveId, JSON.stringify(value2));
          } catch (e) {
          }
          currentSettings = value2;
        },
        now() {
          return now();
        }
      };
      if (hook) {
        hook.on(HOOK_PLUGIN_SETTINGS_SET, (pluginId, value2) => {
          if (pluginId === this.plugin.id) {
            this.fallbacks.setSettings(value2);
          }
        });
      }
      this.proxiedOn = new Proxy({}, {
        get: (_target, prop) => {
          if (this.target) {
            return this.target.on[prop];
          } else {
            return (...args) => {
              this.onQueue.push({
                method: prop,
                args
              });
            };
          }
        }
      });
      this.proxiedTarget = new Proxy({}, {
        get: (_target, prop) => {
          if (this.target) {
            return this.target[prop];
          } else if (prop === "on") {
            return this.proxiedOn;
          } else if (Object.keys(this.fallbacks).includes(prop)) {
            return (...args) => {
              this.targetQueue.push({
                method: prop,
                args,
                resolve: () => {
                }
              });
              return this.fallbacks[prop](...args);
            };
          } else {
            return (...args) => {
              return new Promise((resolve) => {
                this.targetQueue.push({
                  method: prop,
                  args,
                  resolve
                });
              });
            };
          }
        }
      });
    }
    async setRealTarget(target) {
      this.target = target;
      for (const item of this.onQueue) {
        this.target.on[item.method](...item.args);
      }
      for (const item of this.targetQueue) {
        item.resolve(await this.target[item.method](...item.args));
      }
    }
  }
  function setupDevtoolsPlugin(pluginDescriptor, setupFn) {
    const descriptor = pluginDescriptor;
    const target = getTarget();
    const hook = getDevtoolsGlobalHook();
    const enableProxy = isProxyAvailable && descriptor.enableEarlyProxy;
    if (hook && (target.__VUE_DEVTOOLS_PLUGIN_API_AVAILABLE__ || !enableProxy)) {
      hook.emit(HOOK_SETUP, pluginDescriptor, setupFn);
    } else {
      const proxy = enableProxy ? new ApiProxy(descriptor, hook) : null;
      const list = target.__VUE_DEVTOOLS_PLUGINS__ = target.__VUE_DEVTOOLS_PLUGINS__ || [];
      list.push({
        pluginDescriptor: descriptor,
        setupFn,
        proxy
      });
      if (proxy)
        setupFn(proxy.proxiedTarget);
    }
  }
  /*!
   * pinia v2.1.7
   * (c) 2023 Eduardo San Martin Morote
   * @license MIT
   */
  let activePinia;
  const setActivePinia = (pinia2) => activePinia = pinia2;
  const piniaSymbol = Symbol("pinia");
  function isPlainObject$1(o) {
    return o && typeof o === "object" && Object.prototype.toString.call(o) === "[object Object]" && typeof o.toJSON !== "function";
  }
  var MutationType;
  (function(MutationType2) {
    MutationType2["direct"] = "direct";
    MutationType2["patchObject"] = "patch object";
    MutationType2["patchFunction"] = "patch function";
  })(MutationType || (MutationType = {}));
  const IS_CLIENT = typeof window !== "undefined";
  const USE_DEVTOOLS = IS_CLIENT;
  const _global = /* @__PURE__ */ (() => typeof window === "object" && window.window === window ? window : typeof self === "object" && self.self === self ? self : typeof global === "object" && global.global === global ? global : typeof globalThis === "object" ? globalThis : { HTMLElement: null })();
  function bom(blob, { autoBom = false } = {}) {
    if (autoBom && /^\s*(?:text\/\S*|application\/xml|\S*\/\S*\+xml)\s*;.*charset\s*=\s*utf-8/i.test(blob.type)) {
      return new Blob([String.fromCharCode(65279), blob], { type: blob.type });
    }
    return blob;
  }
  function download(url2, name, opts) {
    const xhr = new XMLHttpRequest();
    xhr.open("GET", url2);
    xhr.responseType = "blob";
    xhr.onload = function() {
      saveAs(xhr.response, name, opts);
    };
    xhr.onerror = function() {
      console.error("could not download file");
    };
    xhr.send();
  }
  function corsEnabled(url2) {
    const xhr = new XMLHttpRequest();
    xhr.open("HEAD", url2, false);
    try {
      xhr.send();
    } catch (e) {
    }
    return xhr.status >= 200 && xhr.status <= 299;
  }
  function click(node2) {
    try {
      node2.dispatchEvent(new MouseEvent("click"));
    } catch (e) {
      const evt = document.createEvent("MouseEvents");
      evt.initMouseEvent("click", true, true, window, 0, 0, 0, 80, 20, false, false, false, false, 0, null);
      node2.dispatchEvent(evt);
    }
  }
  const _navigator = typeof navigator === "object" ? navigator : { userAgent: "" };
  const isMacOSWebView = /* @__PURE__ */ (() => /Macintosh/.test(_navigator.userAgent) && /AppleWebKit/.test(_navigator.userAgent) && !/Safari/.test(_navigator.userAgent))();
  const saveAs = !IS_CLIENT ? () => {
  } : (
    // Use download attribute first if possible (#193 Lumia mobile) unless this is a macOS WebView or mini program
    typeof HTMLAnchorElement !== "undefined" && "download" in HTMLAnchorElement.prototype && !isMacOSWebView ? downloadSaveAs : (
      // Use msSaveOrOpenBlob as a second approach
      "msSaveOrOpenBlob" in _navigator ? msSaveAs : (
        // Fallback to using FileReader and a popup
        fileSaverSaveAs
      )
    )
  );
  function downloadSaveAs(blob, name = "download", opts) {
    const a = document.createElement("a");
    a.download = name;
    a.rel = "noopener";
    if (typeof blob === "string") {
      a.href = blob;
      if (a.origin !== location.origin) {
        if (corsEnabled(a.href)) {
          download(blob, name, opts);
        } else {
          a.target = "_blank";
          click(a);
        }
      } else {
        click(a);
      }
    } else {
      a.href = URL.createObjectURL(blob);
      setTimeout(function() {
        URL.revokeObjectURL(a.href);
      }, 4e4);
      setTimeout(function() {
        click(a);
      }, 0);
    }
  }
  function msSaveAs(blob, name = "download", opts) {
    if (typeof blob === "string") {
      if (corsEnabled(blob)) {
        download(blob, name, opts);
      } else {
        const a = document.createElement("a");
        a.href = blob;
        a.target = "_blank";
        setTimeout(function() {
          click(a);
        });
      }
    } else {
      navigator.msSaveOrOpenBlob(bom(blob, opts), name);
    }
  }
  function fileSaverSaveAs(blob, name, opts, popup) {
    popup = popup || open("", "_blank");
    if (popup) {
      popup.document.title = popup.document.body.innerText = "downloading...";
    }
    if (typeof blob === "string")
      return download(blob, name, opts);
    const force = blob.type === "application/octet-stream";
    const isSafari = /constructor/i.test(String(_global.HTMLElement)) || "safari" in _global;
    const isChromeIOS = /CriOS\/[\d]+/.test(navigator.userAgent);
    if ((isChromeIOS || force && isSafari || isMacOSWebView) && typeof FileReader !== "undefined") {
      const reader = new FileReader();
      reader.onloadend = function() {
        let url2 = reader.result;
        if (typeof url2 !== "string") {
          popup = null;
          throw new Error("Wrong reader.result type");
        }
        url2 = isChromeIOS ? url2 : url2.replace(/^data:[^;]*;/, "data:attachment/file;");
        if (popup) {
          popup.location.href = url2;
        } else {
          location.assign(url2);
        }
        popup = null;
      };
      reader.readAsDataURL(blob);
    } else {
      const url2 = URL.createObjectURL(blob);
      if (popup)
        popup.location.assign(url2);
      else
        location.href = url2;
      popup = null;
      setTimeout(function() {
        URL.revokeObjectURL(url2);
      }, 4e4);
    }
  }
  function toastMessage(message, type2) {
    const piniaMessage = "🍍 " + message;
    if (typeof __VUE_DEVTOOLS_TOAST__ === "function") {
      __VUE_DEVTOOLS_TOAST__(piniaMessage, type2);
    } else if (type2 === "error") {
      console.error(piniaMessage);
    } else if (type2 === "warn") {
      console.warn(piniaMessage);
    } else {
      console.log(piniaMessage);
    }
  }
  function isPinia(o) {
    return "_a" in o && "install" in o;
  }
  function checkClipboardAccess() {
    if (!("clipboard" in navigator)) {
      toastMessage(`Your browser doesn't support the Clipboard API`, "error");
      return true;
    }
  }
  function checkNotFocusedError(error2) {
    if (error2 instanceof Error && error2.message.toLowerCase().includes("document is not focused")) {
      toastMessage('You need to activate the "Emulate a focused page" setting in the "Rendering" panel of devtools.', "warn");
      return true;
    }
    return false;
  }
  async function actionGlobalCopyState(pinia2) {
    if (checkClipboardAccess())
      return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(pinia2.state.value));
      toastMessage("Global state copied to clipboard.");
    } catch (error2) {
      if (checkNotFocusedError(error2))
        return;
      toastMessage(`Failed to serialize the state. Check the console for more details.`, "error");
      console.error(error2);
    }
  }
  async function actionGlobalPasteState(pinia2) {
    if (checkClipboardAccess())
      return;
    try {
      loadStoresState(pinia2, JSON.parse(await navigator.clipboard.readText()));
      toastMessage("Global state pasted from clipboard.");
    } catch (error2) {
      if (checkNotFocusedError(error2))
        return;
      toastMessage(`Failed to deserialize the state from clipboard. Check the console for more details.`, "error");
      console.error(error2);
    }
  }
  async function actionGlobalSaveState(pinia2) {
    try {
      saveAs(new Blob([JSON.stringify(pinia2.state.value)], {
        type: "text/plain;charset=utf-8"
      }), "pinia-state.json");
    } catch (error2) {
      toastMessage(`Failed to export the state as JSON. Check the console for more details.`, "error");
      console.error(error2);
    }
  }
  let fileInput;
  function getFileOpener() {
    if (!fileInput) {
      fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.accept = ".json";
    }
    function openFile() {
      return new Promise((resolve, reject) => {
        fileInput.onchange = async () => {
          const files = fileInput.files;
          if (!files)
            return resolve(null);
          const file = files.item(0);
          if (!file)
            return resolve(null);
          return resolve({ text: await file.text(), file });
        };
        fileInput.oncancel = () => resolve(null);
        fileInput.onerror = reject;
        fileInput.click();
      });
    }
    return openFile;
  }
  async function actionGlobalOpenStateFile(pinia2) {
    try {
      const open2 = getFileOpener();
      const result = await open2();
      if (!result)
        return;
      const { text, file } = result;
      loadStoresState(pinia2, JSON.parse(text));
      toastMessage(`Global state imported from "${file.name}".`);
    } catch (error2) {
      toastMessage(`Failed to import the state from JSON. Check the console for more details.`, "error");
      console.error(error2);
    }
  }
  function loadStoresState(pinia2, state) {
    for (const key in state) {
      const storeState = pinia2.state.value[key];
      if (storeState) {
        Object.assign(storeState, state[key]);
      } else {
        pinia2.state.value[key] = state[key];
      }
    }
  }
  function formatDisplay(display) {
    return {
      _custom: {
        display
      }
    };
  }
  const PINIA_ROOT_LABEL = "🍍 Pinia (root)";
  const PINIA_ROOT_ID = "_root";
  function formatStoreForInspectorTree(store) {
    return isPinia(store) ? {
      id: PINIA_ROOT_ID,
      label: PINIA_ROOT_LABEL
    } : {
      id: store.$id,
      label: store.$id
    };
  }
  function formatStoreForInspectorState(store) {
    if (isPinia(store)) {
      const storeNames = Array.from(store._s.keys());
      const storeMap = store._s;
      const state2 = {
        state: storeNames.map((storeId) => ({
          editable: true,
          key: storeId,
          value: store.state.value[storeId]
        })),
        getters: storeNames.filter((id) => storeMap.get(id)._getters).map((id) => {
          const store2 = storeMap.get(id);
          return {
            editable: false,
            key: id,
            value: store2._getters.reduce((getters, key) => {
              getters[key] = store2[key];
              return getters;
            }, {})
          };
        })
      };
      return state2;
    }
    const state = {
      state: Object.keys(store.$state).map((key) => ({
        editable: true,
        key,
        value: store.$state[key]
      }))
    };
    if (store._getters && store._getters.length) {
      state.getters = store._getters.map((getterName) => ({
        editable: false,
        key: getterName,
        value: store[getterName]
      }));
    }
    if (store._customProperties.size) {
      state.customProperties = Array.from(store._customProperties).map((key) => ({
        editable: true,
        key,
        value: store[key]
      }));
    }
    return state;
  }
  function formatEventData(events) {
    if (!events)
      return {};
    if (Array.isArray(events)) {
      return events.reduce((data, event) => {
        data.keys.push(event.key);
        data.operations.push(event.type);
        data.oldValue[event.key] = event.oldValue;
        data.newValue[event.key] = event.newValue;
        return data;
      }, {
        oldValue: {},
        keys: [],
        operations: [],
        newValue: {}
      });
    } else {
      return {
        operation: formatDisplay(events.type),
        key: formatDisplay(events.key),
        oldValue: events.oldValue,
        newValue: events.newValue
      };
    }
  }
  function formatMutationType(type2) {
    switch (type2) {
      case MutationType.direct:
        return "mutation";
      case MutationType.patchFunction:
        return "$patch";
      case MutationType.patchObject:
        return "$patch";
      default:
        return "unknown";
    }
  }
  let isTimelineActive = true;
  const componentStateTypes = [];
  const MUTATIONS_LAYER_ID = "pinia:mutations";
  const INSPECTOR_ID = "pinia";
  const { assign: assign$1 } = Object;
  const getStoreType = (id) => "🍍 " + id;
  function registerPiniaDevtools(app, pinia2) {
    setupDevtoolsPlugin({
      id: "dev.esm.pinia",
      label: "Pinia 🍍",
      logo: "https://pinia.vuejs.org/logo.svg",
      packageName: "pinia",
      homepage: "https://pinia.vuejs.org",
      componentStateTypes,
      app
    }, (api) => {
      if (typeof api.now !== "function") {
        toastMessage("You seem to be using an outdated version of Vue Devtools. Are you still using the Beta release instead of the stable one? You can find the links at https://devtools.vuejs.org/guide/installation.html.");
      }
      api.addTimelineLayer({
        id: MUTATIONS_LAYER_ID,
        label: `Pinia 🍍`,
        color: 15064968
      });
      api.addInspector({
        id: INSPECTOR_ID,
        label: "Pinia 🍍",
        icon: "storage",
        treeFilterPlaceholder: "Search stores",
        actions: [
          {
            icon: "content_copy",
            action: () => {
              actionGlobalCopyState(pinia2);
            },
            tooltip: "Serialize and copy the state"
          },
          {
            icon: "content_paste",
            action: async () => {
              await actionGlobalPasteState(pinia2);
              api.sendInspectorTree(INSPECTOR_ID);
              api.sendInspectorState(INSPECTOR_ID);
            },
            tooltip: "Replace the state with the content of your clipboard"
          },
          {
            icon: "save",
            action: () => {
              actionGlobalSaveState(pinia2);
            },
            tooltip: "Save the state as a JSON file"
          },
          {
            icon: "folder_open",
            action: async () => {
              await actionGlobalOpenStateFile(pinia2);
              api.sendInspectorTree(INSPECTOR_ID);
              api.sendInspectorState(INSPECTOR_ID);
            },
            tooltip: "Import the state from a JSON file"
          }
        ],
        nodeActions: [
          {
            icon: "restore",
            tooltip: 'Reset the state (with "$reset")',
            action: (nodeId) => {
              const store = pinia2._s.get(nodeId);
              if (!store) {
                toastMessage(`Cannot reset "${nodeId}" store because it wasn't found.`, "warn");
              } else if (typeof store.$reset !== "function") {
                toastMessage(`Cannot reset "${nodeId}" store because it doesn't have a "$reset" method implemented.`, "warn");
              } else {
                store.$reset();
                toastMessage(`Store "${nodeId}" reset.`);
              }
            }
          }
        ]
      });
      api.on.inspectComponent((payload, ctx) => {
        const proxy = payload.componentInstance && payload.componentInstance.proxy;
        if (proxy && proxy._pStores) {
          const piniaStores = payload.componentInstance.proxy._pStores;
          Object.values(piniaStores).forEach((store) => {
            payload.instanceData.state.push({
              type: getStoreType(store.$id),
              key: "state",
              editable: true,
              value: store._isOptionsAPI ? {
                _custom: {
                  value: vue.toRaw(store.$state),
                  actions: [
                    {
                      icon: "restore",
                      tooltip: "Reset the state of this store",
                      action: () => store.$reset()
                    }
                  ]
                }
              } : (
                // NOTE: workaround to unwrap transferred refs
                Object.keys(store.$state).reduce((state, key) => {
                  state[key] = store.$state[key];
                  return state;
                }, {})
              )
            });
            if (store._getters && store._getters.length) {
              payload.instanceData.state.push({
                type: getStoreType(store.$id),
                key: "getters",
                editable: false,
                value: store._getters.reduce((getters, key) => {
                  try {
                    getters[key] = store[key];
                  } catch (error2) {
                    getters[key] = error2;
                  }
                  return getters;
                }, {})
              });
            }
          });
        }
      });
      api.on.getInspectorTree((payload) => {
        if (payload.app === app && payload.inspectorId === INSPECTOR_ID) {
          let stores = [pinia2];
          stores = stores.concat(Array.from(pinia2._s.values()));
          payload.rootNodes = (payload.filter ? stores.filter((store) => "$id" in store ? store.$id.toLowerCase().includes(payload.filter.toLowerCase()) : PINIA_ROOT_LABEL.toLowerCase().includes(payload.filter.toLowerCase())) : stores).map(formatStoreForInspectorTree);
        }
      });
      api.on.getInspectorState((payload) => {
        if (payload.app === app && payload.inspectorId === INSPECTOR_ID) {
          const inspectedStore = payload.nodeId === PINIA_ROOT_ID ? pinia2 : pinia2._s.get(payload.nodeId);
          if (!inspectedStore) {
            return;
          }
          if (inspectedStore) {
            payload.state = formatStoreForInspectorState(inspectedStore);
          }
        }
      });
      api.on.editInspectorState((payload, ctx) => {
        if (payload.app === app && payload.inspectorId === INSPECTOR_ID) {
          const inspectedStore = payload.nodeId === PINIA_ROOT_ID ? pinia2 : pinia2._s.get(payload.nodeId);
          if (!inspectedStore) {
            return toastMessage(`store "${payload.nodeId}" not found`, "error");
          }
          const { path } = payload;
          if (!isPinia(inspectedStore)) {
            if (path.length !== 1 || !inspectedStore._customProperties.has(path[0]) || path[0] in inspectedStore.$state) {
              path.unshift("$state");
            }
          } else {
            path.unshift("state");
          }
          isTimelineActive = false;
          payload.set(inspectedStore, path, payload.state.value);
          isTimelineActive = true;
        }
      });
      api.on.editComponentState((payload) => {
        if (payload.type.startsWith("🍍")) {
          const storeId = payload.type.replace(/^🍍\s*/, "");
          const store = pinia2._s.get(storeId);
          if (!store) {
            return toastMessage(`store "${storeId}" not found`, "error");
          }
          const { path } = payload;
          if (path[0] !== "state") {
            return toastMessage(`Invalid path for store "${storeId}":
${path}
Only state can be modified.`);
          }
          path[0] = "$state";
          isTimelineActive = false;
          payload.set(store, path, payload.state.value);
          isTimelineActive = true;
        }
      });
    });
  }
  function addStoreToDevtools(app, store) {
    if (!componentStateTypes.includes(getStoreType(store.$id))) {
      componentStateTypes.push(getStoreType(store.$id));
    }
    setupDevtoolsPlugin({
      id: "dev.esm.pinia",
      label: "Pinia 🍍",
      logo: "https://pinia.vuejs.org/logo.svg",
      packageName: "pinia",
      homepage: "https://pinia.vuejs.org",
      componentStateTypes,
      app,
      settings: {
        logStoreChanges: {
          label: "Notify about new/deleted stores",
          type: "boolean",
          defaultValue: true
        }
        // useEmojis: {
        //   label: 'Use emojis in messages ⚡️',
        //   type: 'boolean',
        //   defaultValue: true,
        // },
      }
    }, (api) => {
      const now2 = typeof api.now === "function" ? api.now.bind(api) : Date.now;
      store.$onAction(({ after, onError, name, args }) => {
        const groupId = runningActionId++;
        api.addTimelineEvent({
          layerId: MUTATIONS_LAYER_ID,
          event: {
            time: now2(),
            title: "🛫 " + name,
            subtitle: "start",
            data: {
              store: formatDisplay(store.$id),
              action: formatDisplay(name),
              args
            },
            groupId
          }
        });
        after((result) => {
          activeAction = void 0;
          api.addTimelineEvent({
            layerId: MUTATIONS_LAYER_ID,
            event: {
              time: now2(),
              title: "🛬 " + name,
              subtitle: "end",
              data: {
                store: formatDisplay(store.$id),
                action: formatDisplay(name),
                args,
                result
              },
              groupId
            }
          });
        });
        onError((error2) => {
          activeAction = void 0;
          api.addTimelineEvent({
            layerId: MUTATIONS_LAYER_ID,
            event: {
              time: now2(),
              logType: "error",
              title: "💥 " + name,
              subtitle: "end",
              data: {
                store: formatDisplay(store.$id),
                action: formatDisplay(name),
                args,
                error: error2
              },
              groupId
            }
          });
        });
      }, true);
      store._customProperties.forEach((name) => {
        vue.watch(() => vue.unref(store[name]), (newValue, oldValue) => {
          api.notifyComponentUpdate();
          api.sendInspectorState(INSPECTOR_ID);
          if (isTimelineActive) {
            api.addTimelineEvent({
              layerId: MUTATIONS_LAYER_ID,
              event: {
                time: now2(),
                title: "Change",
                subtitle: name,
                data: {
                  newValue,
                  oldValue
                },
                groupId: activeAction
              }
            });
          }
        }, { deep: true });
      });
      store.$subscribe(({ events, type: type2 }, state) => {
        api.notifyComponentUpdate();
        api.sendInspectorState(INSPECTOR_ID);
        if (!isTimelineActive)
          return;
        const eventData = {
          time: now2(),
          title: formatMutationType(type2),
          data: assign$1({ store: formatDisplay(store.$id) }, formatEventData(events)),
          groupId: activeAction
        };
        if (type2 === MutationType.patchFunction) {
          eventData.subtitle = "⤵️";
        } else if (type2 === MutationType.patchObject) {
          eventData.subtitle = "🧩";
        } else if (events && !Array.isArray(events)) {
          eventData.subtitle = events.type;
        }
        if (events) {
          eventData.data["rawEvent(s)"] = {
            _custom: {
              display: "DebuggerEvent",
              type: "object",
              tooltip: "raw DebuggerEvent[]",
              value: events
            }
          };
        }
        api.addTimelineEvent({
          layerId: MUTATIONS_LAYER_ID,
          event: eventData
        });
      }, { detached: true, flush: "sync" });
      const hotUpdate = store._hotUpdate;
      store._hotUpdate = vue.markRaw((newStore) => {
        hotUpdate(newStore);
        api.addTimelineEvent({
          layerId: MUTATIONS_LAYER_ID,
          event: {
            time: now2(),
            title: "🔥 " + store.$id,
            subtitle: "HMR update",
            data: {
              store: formatDisplay(store.$id),
              info: formatDisplay(`HMR update`)
            }
          }
        });
        api.notifyComponentUpdate();
        api.sendInspectorTree(INSPECTOR_ID);
        api.sendInspectorState(INSPECTOR_ID);
      });
      const { $dispose } = store;
      store.$dispose = () => {
        $dispose();
        api.notifyComponentUpdate();
        api.sendInspectorTree(INSPECTOR_ID);
        api.sendInspectorState(INSPECTOR_ID);
        api.getSettings().logStoreChanges && toastMessage(`Disposed "${store.$id}" store 🗑`);
      };
      api.notifyComponentUpdate();
      api.sendInspectorTree(INSPECTOR_ID);
      api.sendInspectorState(INSPECTOR_ID);
      api.getSettings().logStoreChanges && toastMessage(`"${store.$id}" store installed 🆕`);
    });
  }
  let runningActionId = 0;
  let activeAction;
  function patchActionForGrouping(store, actionNames, wrapWithProxy) {
    const actions = actionNames.reduce((storeActions, actionName) => {
      storeActions[actionName] = vue.toRaw(store)[actionName];
      return storeActions;
    }, {});
    for (const actionName in actions) {
      store[actionName] = function() {
        const _actionId = runningActionId;
        const trackedStore = wrapWithProxy ? new Proxy(store, {
          get(...args) {
            activeAction = _actionId;
            return Reflect.get(...args);
          },
          set(...args) {
            activeAction = _actionId;
            return Reflect.set(...args);
          }
        }) : store;
        activeAction = _actionId;
        const retValue = actions[actionName].apply(trackedStore, arguments);
        activeAction = void 0;
        return retValue;
      };
    }
  }
  function devtoolsPlugin({ app, store, options }) {
    if (store.$id.startsWith("__hot:")) {
      return;
    }
    store._isOptionsAPI = !!options.state;
    patchActionForGrouping(store, Object.keys(options.actions), store._isOptionsAPI);
    const originalHotUpdate = store._hotUpdate;
    vue.toRaw(store)._hotUpdate = function(newStore) {
      originalHotUpdate.apply(this, arguments);
      patchActionForGrouping(store, Object.keys(newStore._hmrPayload.actions), !!store._isOptionsAPI);
    };
    addStoreToDevtools(
      app,
      // FIXME: is there a way to allow the assignment from Store<Id, S, G, A> to StoreGeneric?
      store
    );
  }
  function createPinia() {
    const scope = vue.effectScope(true);
    const state = scope.run(() => vue.ref({}));
    let _p = [];
    let toBeInstalled = [];
    const pinia2 = vue.markRaw({
      install(app) {
        setActivePinia(pinia2);
        {
          pinia2._a = app;
          app.provide(piniaSymbol, pinia2);
          app.config.globalProperties.$pinia = pinia2;
          if (USE_DEVTOOLS) {
            registerPiniaDevtools(app, pinia2);
          }
          toBeInstalled.forEach((plugin) => _p.push(plugin));
          toBeInstalled = [];
        }
      },
      use(plugin) {
        if (!this._a && !isVue2) {
          toBeInstalled.push(plugin);
        } else {
          _p.push(plugin);
        }
        return this;
      },
      _p,
      // it's actually undefined here
      // @ts-expect-error
      _a: null,
      _e: scope,
      _s: /* @__PURE__ */ new Map(),
      state
    });
    if (USE_DEVTOOLS && typeof Proxy !== "undefined") {
      pinia2.use(devtoolsPlugin);
    }
    return pinia2;
  }
  function patchObject(newState, oldState) {
    for (const key in oldState) {
      const subPatch = oldState[key];
      if (!(key in newState)) {
        continue;
      }
      const targetValue = newState[key];
      if (isPlainObject$1(targetValue) && isPlainObject$1(subPatch) && !vue.isRef(subPatch) && !vue.isReactive(subPatch)) {
        newState[key] = patchObject(targetValue, subPatch);
      } else {
        {
          newState[key] = subPatch;
        }
      }
    }
    return newState;
  }
  const noop = () => {
  };
  function addSubscription(subscriptions, callback, detached, onCleanup = noop) {
    subscriptions.push(callback);
    const removeSubscription = () => {
      const idx = subscriptions.indexOf(callback);
      if (idx > -1) {
        subscriptions.splice(idx, 1);
        onCleanup();
      }
    };
    if (!detached && vue.getCurrentScope()) {
      vue.onScopeDispose(removeSubscription);
    }
    return removeSubscription;
  }
  function triggerSubscriptions(subscriptions, ...args) {
    subscriptions.slice().forEach((callback) => {
      callback(...args);
    });
  }
  const fallbackRunWithContext = (fn) => fn();
  function mergeReactiveObjects(target, patchToApply) {
    if (target instanceof Map && patchToApply instanceof Map) {
      patchToApply.forEach((value2, key) => target.set(key, value2));
    }
    if (target instanceof Set && patchToApply instanceof Set) {
      patchToApply.forEach(target.add, target);
    }
    for (const key in patchToApply) {
      if (!patchToApply.hasOwnProperty(key))
        continue;
      const subPatch = patchToApply[key];
      const targetValue = target[key];
      if (isPlainObject$1(targetValue) && isPlainObject$1(subPatch) && target.hasOwnProperty(key) && !vue.isRef(subPatch) && !vue.isReactive(subPatch)) {
        target[key] = mergeReactiveObjects(targetValue, subPatch);
      } else {
        target[key] = subPatch;
      }
    }
    return target;
  }
  const skipHydrateSymbol = Symbol("pinia:skipHydration");
  function shouldHydrate(obj) {
    return !isPlainObject$1(obj) || !obj.hasOwnProperty(skipHydrateSymbol);
  }
  const { assign } = Object;
  function isComputed(o) {
    return !!(vue.isRef(o) && o.effect);
  }
  function createOptionsStore(id, options, pinia2, hot) {
    const { state, actions, getters } = options;
    const initialState = pinia2.state.value[id];
    let store;
    function setup() {
      if (!initialState && !hot) {
        {
          pinia2.state.value[id] = state ? state() : {};
        }
      }
      const localState = hot ? (
        // use ref() to unwrap refs inside state TODO: check if this is still necessary
        vue.toRefs(vue.ref(state ? state() : {}).value)
      ) : vue.toRefs(pinia2.state.value[id]);
      return assign(localState, actions, Object.keys(getters || {}).reduce((computedGetters, name) => {
        if (name in localState) {
          console.warn(`[🍍]: A getter cannot have the same name as another state property. Rename one of them. Found with "${name}" in store "${id}".`);
        }
        computedGetters[name] = vue.markRaw(vue.computed(() => {
          setActivePinia(pinia2);
          const store2 = pinia2._s.get(id);
          return getters[name].call(store2, store2);
        }));
        return computedGetters;
      }, {}));
    }
    store = createSetupStore(id, setup, options, pinia2, hot, true);
    return store;
  }
  function createSetupStore($id, setup, options = {}, pinia2, hot, isOptionsStore) {
    let scope;
    const optionsForPlugin = assign({ actions: {} }, options);
    if (!pinia2._e.active) {
      throw new Error("Pinia destroyed");
    }
    const $subscribeOptions = {
      deep: true
      // flush: 'post',
    };
    {
      $subscribeOptions.onTrigger = (event) => {
        if (isListening) {
          debuggerEvents = event;
        } else if (isListening == false && !store._hotUpdating) {
          if (Array.isArray(debuggerEvents)) {
            debuggerEvents.push(event);
          } else {
            console.error("🍍 debuggerEvents should be an array. This is most likely an internal Pinia bug.");
          }
        }
      };
    }
    let isListening;
    let isSyncListening;
    let subscriptions = [];
    let actionSubscriptions = [];
    let debuggerEvents;
    const initialState = pinia2.state.value[$id];
    if (!isOptionsStore && !initialState && !hot) {
      {
        pinia2.state.value[$id] = {};
      }
    }
    const hotState = vue.ref({});
    let activeListener;
    function $patch(partialStateOrMutator) {
      let subscriptionMutation;
      isListening = isSyncListening = false;
      {
        debuggerEvents = [];
      }
      if (typeof partialStateOrMutator === "function") {
        partialStateOrMutator(pinia2.state.value[$id]);
        subscriptionMutation = {
          type: MutationType.patchFunction,
          storeId: $id,
          events: debuggerEvents
        };
      } else {
        mergeReactiveObjects(pinia2.state.value[$id], partialStateOrMutator);
        subscriptionMutation = {
          type: MutationType.patchObject,
          payload: partialStateOrMutator,
          storeId: $id,
          events: debuggerEvents
        };
      }
      const myListenerId = activeListener = Symbol();
      vue.nextTick().then(() => {
        if (activeListener === myListenerId) {
          isListening = true;
        }
      });
      isSyncListening = true;
      triggerSubscriptions(subscriptions, subscriptionMutation, pinia2.state.value[$id]);
    }
    const $reset = isOptionsStore ? function $reset2() {
      const { state } = options;
      const newState = state ? state() : {};
      this.$patch(($state) => {
        assign($state, newState);
      });
    } : (
      /* istanbul ignore next */
      () => {
        throw new Error(`🍍: Store "${$id}" is built using the setup syntax and does not implement $reset().`);
      }
    );
    function $dispose() {
      scope.stop();
      subscriptions = [];
      actionSubscriptions = [];
      pinia2._s.delete($id);
    }
    function wrapAction(name, action) {
      return function() {
        setActivePinia(pinia2);
        const args = Array.from(arguments);
        const afterCallbackList = [];
        const onErrorCallbackList = [];
        function after(callback) {
          afterCallbackList.push(callback);
        }
        function onError(callback) {
          onErrorCallbackList.push(callback);
        }
        triggerSubscriptions(actionSubscriptions, {
          args,
          name,
          store,
          after,
          onError
        });
        let ret;
        try {
          ret = action.apply(this && this.$id === $id ? this : store, args);
        } catch (error2) {
          triggerSubscriptions(onErrorCallbackList, error2);
          throw error2;
        }
        if (ret instanceof Promise) {
          return ret.then((value2) => {
            triggerSubscriptions(afterCallbackList, value2);
            return value2;
          }).catch((error2) => {
            triggerSubscriptions(onErrorCallbackList, error2);
            return Promise.reject(error2);
          });
        }
        triggerSubscriptions(afterCallbackList, ret);
        return ret;
      };
    }
    const _hmrPayload = /* @__PURE__ */ vue.markRaw({
      actions: {},
      getters: {},
      state: [],
      hotState
    });
    const partialStore = {
      _p: pinia2,
      // _s: scope,
      $id,
      $onAction: addSubscription.bind(null, actionSubscriptions),
      $patch,
      $reset,
      $subscribe(callback, options2 = {}) {
        const removeSubscription = addSubscription(subscriptions, callback, options2.detached, () => stopWatcher());
        const stopWatcher = scope.run(() => vue.watch(() => pinia2.state.value[$id], (state) => {
          if (options2.flush === "sync" ? isSyncListening : isListening) {
            callback({
              storeId: $id,
              type: MutationType.direct,
              events: debuggerEvents
            }, state);
          }
        }, assign({}, $subscribeOptions, options2)));
        return removeSubscription;
      },
      $dispose
    };
    const store = vue.reactive(assign(
      {
        _hmrPayload,
        _customProperties: vue.markRaw(/* @__PURE__ */ new Set())
        // devtools custom properties
      },
      partialStore
      // must be added later
      // setupStore
    ));
    pinia2._s.set($id, store);
    const runWithContext = pinia2._a && pinia2._a.runWithContext || fallbackRunWithContext;
    const setupStore = runWithContext(() => pinia2._e.run(() => (scope = vue.effectScope()).run(setup)));
    for (const key in setupStore) {
      const prop = setupStore[key];
      if (vue.isRef(prop) && !isComputed(prop) || vue.isReactive(prop)) {
        if (hot) {
          set$1(hotState.value, key, vue.toRef(setupStore, key));
        } else if (!isOptionsStore) {
          if (initialState && shouldHydrate(prop)) {
            if (vue.isRef(prop)) {
              prop.value = initialState[key];
            } else {
              mergeReactiveObjects(prop, initialState[key]);
            }
          }
          {
            pinia2.state.value[$id][key] = prop;
          }
        }
        {
          _hmrPayload.state.push(key);
        }
      } else if (typeof prop === "function") {
        const actionValue = hot ? prop : wrapAction(key, prop);
        {
          setupStore[key] = actionValue;
        }
        {
          _hmrPayload.actions[key] = prop;
        }
        optionsForPlugin.actions[key] = prop;
      } else {
        if (isComputed(prop)) {
          _hmrPayload.getters[key] = isOptionsStore ? (
            // @ts-expect-error
            options.getters[key]
          ) : prop;
          if (IS_CLIENT) {
            const getters = setupStore._getters || // @ts-expect-error: same
            (setupStore._getters = vue.markRaw([]));
            getters.push(key);
          }
        }
      }
    }
    {
      assign(store, setupStore);
      assign(vue.toRaw(store), setupStore);
    }
    Object.defineProperty(store, "$state", {
      get: () => hot ? hotState.value : pinia2.state.value[$id],
      set: (state) => {
        if (hot) {
          throw new Error("cannot set hotState");
        }
        $patch(($state) => {
          assign($state, state);
        });
      }
    });
    {
      store._hotUpdate = vue.markRaw((newStore) => {
        store._hotUpdating = true;
        newStore._hmrPayload.state.forEach((stateKey) => {
          if (stateKey in store.$state) {
            const newStateTarget = newStore.$state[stateKey];
            const oldStateSource = store.$state[stateKey];
            if (typeof newStateTarget === "object" && isPlainObject$1(newStateTarget) && isPlainObject$1(oldStateSource)) {
              patchObject(newStateTarget, oldStateSource);
            } else {
              newStore.$state[stateKey] = oldStateSource;
            }
          }
          set$1(store, stateKey, vue.toRef(newStore.$state, stateKey));
        });
        Object.keys(store.$state).forEach((stateKey) => {
          if (!(stateKey in newStore.$state)) {
            del(store, stateKey);
          }
        });
        isListening = false;
        isSyncListening = false;
        pinia2.state.value[$id] = vue.toRef(newStore._hmrPayload, "hotState");
        isSyncListening = true;
        vue.nextTick().then(() => {
          isListening = true;
        });
        for (const actionName in newStore._hmrPayload.actions) {
          const action = newStore[actionName];
          set$1(store, actionName, wrapAction(actionName, action));
        }
        for (const getterName in newStore._hmrPayload.getters) {
          const getter = newStore._hmrPayload.getters[getterName];
          const getterValue = isOptionsStore ? (
            // special handling of options api
            vue.computed(() => {
              setActivePinia(pinia2);
              return getter.call(store, store);
            })
          ) : getter;
          set$1(store, getterName, getterValue);
        }
        Object.keys(store._hmrPayload.getters).forEach((key) => {
          if (!(key in newStore._hmrPayload.getters)) {
            del(store, key);
          }
        });
        Object.keys(store._hmrPayload.actions).forEach((key) => {
          if (!(key in newStore._hmrPayload.actions)) {
            del(store, key);
          }
        });
        store._hmrPayload = newStore._hmrPayload;
        store._getters = newStore._getters;
        store._hotUpdating = false;
      });
    }
    if (USE_DEVTOOLS) {
      const nonEnumerable = {
        writable: true,
        configurable: true,
        // avoid warning on devtools trying to display this property
        enumerable: false
      };
      ["_p", "_hmrPayload", "_getters", "_customProperties"].forEach((p) => {
        Object.defineProperty(store, p, assign({ value: store[p] }, nonEnumerable));
      });
    }
    pinia2._p.forEach((extender) => {
      if (USE_DEVTOOLS) {
        const extensions = scope.run(() => extender({
          store,
          app: pinia2._a,
          pinia: pinia2,
          options: optionsForPlugin
        }));
        Object.keys(extensions || {}).forEach((key) => store._customProperties.add(key));
        assign(store, extensions);
      } else {
        assign(store, scope.run(() => extender({
          store,
          app: pinia2._a,
          pinia: pinia2,
          options: optionsForPlugin
        })));
      }
    });
    if (store.$state && typeof store.$state === "object" && typeof store.$state.constructor === "function" && !store.$state.constructor.toString().includes("[native code]")) {
      console.warn(`[🍍]: The "state" must be a plain object. It cannot be
	state: () => new MyClass()
Found in store "${store.$id}".`);
    }
    if (initialState && isOptionsStore && options.hydrate) {
      options.hydrate(store.$state, initialState);
    }
    isListening = true;
    isSyncListening = true;
    return store;
  }
  function defineStore(idOrOptions, setup, setupOptions) {
    let id;
    let options;
    const isSetupStore = typeof setup === "function";
    if (typeof idOrOptions === "string") {
      id = idOrOptions;
      options = isSetupStore ? setupOptions : setup;
    } else {
      options = idOrOptions;
      id = idOrOptions.id;
      if (typeof id !== "string") {
        throw new Error(`[🍍]: "defineStore()" must be passed a store id as its first argument.`);
      }
    }
    function useStore(pinia2, hot) {
      const hasContext = vue.hasInjectionContext();
      pinia2 = // in test mode, ignore the argument provided as we can always retrieve a
      // pinia instance with getActivePinia()
      pinia2 || (hasContext ? vue.inject(piniaSymbol, null) : null);
      if (pinia2)
        setActivePinia(pinia2);
      if (!activePinia) {
        throw new Error(`[🍍]: "getActivePinia()" was called but there was no active Pinia. Are you trying to use a store before calling "app.use(pinia)"?
See https://pinia.vuejs.org/core-concepts/outside-component-usage.html for help.
This will fail in production.`);
      }
      pinia2 = activePinia;
      if (!pinia2._s.has(id)) {
        if (isSetupStore) {
          createSetupStore(id, setup, options, pinia2);
        } else {
          createOptionsStore(id, options, pinia2);
        }
        {
          useStore._pinia = pinia2;
        }
      }
      const store = pinia2._s.get(id);
      if (hot) {
        const hotId = "__hot:" + id;
        const newStore = isSetupStore ? createSetupStore(hotId, setup, options, pinia2, true) : createOptionsStore(hotId, assign({}, options), pinia2, true);
        hot._hotUpdate(newStore);
        delete pinia2.state.value[hotId];
        pinia2._s.delete(hotId);
      }
      if (IS_CLIENT) {
        const currentInstance = vue.getCurrentInstance();
        if (currentInstance && currentInstance.proxy && // avoid adding stores that are just built for hot module replacement
        !hot) {
          const vm = currentInstance.proxy;
          const cache = "_pStores" in vm ? vm._pStores : vm._pStores = {};
          cache[id] = store;
        }
      }
      return store;
    }
    useStore.$id = id;
    return useStore;
  }
  const piniaPersistConfig = (key, paths) => {
    const persist = {
      key,
      storage: {
        setItem(key2, value2) {
          uni.setStorageSync(key2, value2);
        },
        getItem(key2) {
          return uni.getStorageSync(key2);
        }
      },
      // storage: sessionStorage,
      paths
    };
    return persist;
  };
  async function getAddressByCoordinate(position) {
    const {
      longitude,
      latitude
    } = position;
    const key = "0aaabda4351762c7213d291e81116db1";
    const url2 = `https://restapi.amap.com/v3/geocode/regeo?key=${key}&location=${longitude},${latitude}`;
    try {
      const data = await new Promise((resolve, reject) => {
        uni.request({
          url: url2,
          success: (res) => {
            formatAppLog("log", "at utils/tools.js:68", res);
            if (res.data && res.data.regeocode) {
              const {
                province,
                city,
                district,
                township,
                streetNumber
              } = res.data.regeocode.addressComponent;
              return resolve(res.data.regeocode);
            }
          },
          fail: (error2) => {
            reject(error2);
          }
        });
      });
      return data;
    } catch (error2) {
      formatAppLog("error", "at utils/tools.js:89", error2);
    }
  }
  function getObjectURL(file, type2) {
    return window.URL.createObjectURL(new Blob([file], {
      type: type2
    }));
  }
  const useUserStore = defineStore({
    id: "geeker-user",
    state: () => ({
      token: "",
      longitude: "",
      latitude: "",
      address: "",
      mapDetail: {},
      timer: "",
      interval: "",
      userInfo: {
        nickName: "",
        userPhone: "",
        idNumber: "",
        avatar: "",
        type: "",
        auditName: "",
        auditId: "",
        job: ""
      }
    }),
    getters: {},
    actions: {
      // Set Token
      setToken(token) {
        this.token = token;
      },
      // Set setUserInfo
      setUserInfo(name, value2) {
        this.userInfo[name] = value2;
      },
      async Logout() {
        if (!this.token)
          return;
        const {
          retCode,
          retMessage
        } = await uni.Request.exit();
        if (retCode == "000") {
          this.token = "";
          uni.showToast({
            icon: "none",
            title: retMessage
          });
          uni.reLaunch({
            url: "/pages/login/index"
          });
          return true;
        }
      },
      getLocalAddress() {
        let that = this;
        uni.getLocation({
          type: "gcj02",
          geocode: true,
          //设置该参数为true可直接获取经纬度及城市信息
          success: async function(res) {
            that.latitude = res.latitude;
            that.longitude = res.longitude;
            let data = await getAddressByCoordinate({
              latitude: res.latitude,
              longitude: res.longitude
            });
            that.address = data.formatted_address;
            that.mapDetail = data.addressComponent;
          },
          fail: function() {
            uni.Request.savePositionAbnormalAlarm();
            uni.showToast({
              title: "获取地址失败，将导致部分功能不可用",
              icon: "none"
            });
          }
        });
      },
      async savePos() {
        this.getLocalAddress();
        const res = await uni.Request.savePosition({
          address: this.address,
          positionX: this.longitude,
          positionY: this.latitude
        });
        if (res.retCode == "000")
          ;
      },
      //定时保存
      async saveInterval() {
        const {
          retCode,
          result
        } = await uni.Request.getUserPositionFrequency();
        if (retCode == "000") {
          if (result !== this.interval) {
            this.interval = result;
          }
        }
        if (!this.timer || result !== this.interval) {
          this.savePos();
          this.timer = setInterval(async () => {
            this.savePos();
          }, 30 * 60 * 1e3);
        }
      }
    },
    persist: piniaPersistConfig("geeker-user")
  });
  const _export_sfc = (sfc, props2) => {
    const target = sfc.__vccOpts || sfc;
    for (const [key, val] of props2) {
      target[key] = val;
    }
    return target;
  };
  const _sfc_main$1w = {
    __name: "role",
    setup(__props, { expose: __expose }) {
      __expose();
      const userStore = useUserStore();
      const toLogin = (type2) => {
        userStore.userInfo.type = type2;
        uni.navigateTo({
          url: "/pages/login/index"
        });
      };
      const pageHeight = vue.ref(0);
      onLoad(() => {
        uni.getSystemInfo({
          success: (e) => {
            pageHeight.value = e.windowHeight;
          }
        });
      });
      const __returned__ = { userStore, toLogin, pageHeight, get onLoad() {
        return onLoad;
      }, get useUserStore() {
        return useUserStore;
      }, ref: vue.ref, computed: vue.computed };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$1v(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock(
      "view",
      {
        class: "p-[40px] bg-[#00aaff] box-border",
        style: vue.normalizeStyle({ height: $setup.pageHeight + "px" })
      },
      [
        vue.createElementVNode("view", { class: "text-white text-center" }, " 请选择您的身份 "),
        vue.createElementVNode("view", {
          class: "bg-white p-[20px] rounded-[10px] my-[20px] text-center",
          onClick: _cache[0] || (_cache[0] = ($event) => $setup.toLogin(5))
        }, [
          vue.createElementVNode("view", { class: "text-[20px] font-bold" }, " 非羁押人员 "),
          vue.createElementVNode("view", { class: "text-[#999] my-[10px] text-[13px]" }, " 进入非羁押人员端 ")
        ]),
        vue.createElementVNode("view", {
          class: "bg-white p-[20px] rounded-[10px] text-center",
          onClick: _cache[1] || (_cache[1] = ($event) => $setup.toLogin(3))
        }, [
          vue.createElementVNode("view", { class: "text-[20px] font-bold" }, " 民警/检察官/法官 "),
          vue.createElementVNode("view", { class: "text-[#999] my-[10px] text-[13px]" }, " 进入民警/检察官/法官端 ")
        ])
      ],
      4
      /* STYLE */
    );
  }
  const PagesLoginRole = /* @__PURE__ */ _export_sfc(_sfc_main$1w, [["render", _sfc_render$1v], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/login/role.vue"]]);
  const icons = {
    "uicon-level": "",
    "uicon-column-line": "",
    "uicon-checkbox-mark": "",
    "uicon-folder": "",
    "uicon-movie": "",
    "uicon-star-fill": "",
    "uicon-star": "",
    "uicon-phone-fill": "",
    "uicon-phone": "",
    "uicon-apple-fill": "",
    "uicon-chrome-circle-fill": "",
    "uicon-backspace": "",
    "uicon-attach": "",
    "uicon-cut": "",
    "uicon-empty-car": "",
    "uicon-empty-coupon": "",
    "uicon-empty-address": "",
    "uicon-empty-favor": "",
    "uicon-empty-permission": "",
    "uicon-empty-news": "",
    "uicon-empty-search": "",
    "uicon-github-circle-fill": "",
    "uicon-rmb": "",
    "uicon-person-delete-fill": "",
    "uicon-reload": "",
    "uicon-order": "",
    "uicon-server-man": "",
    "uicon-search": "",
    "uicon-fingerprint": "",
    "uicon-more-dot-fill": "",
    "uicon-scan": "",
    "uicon-share-square": "",
    "uicon-map": "",
    "uicon-map-fill": "",
    "uicon-tags": "",
    "uicon-tags-fill": "",
    "uicon-bookmark-fill": "",
    "uicon-bookmark": "",
    "uicon-eye": "",
    "uicon-eye-fill": "",
    "uicon-mic": "",
    "uicon-mic-off": "",
    "uicon-calendar": "",
    "uicon-calendar-fill": "",
    "uicon-trash": "",
    "uicon-trash-fill": "",
    "uicon-play-left": "",
    "uicon-play-right": "",
    "uicon-minus": "",
    "uicon-plus": "",
    "uicon-info": "",
    "uicon-info-circle": "",
    "uicon-info-circle-fill": "",
    "uicon-question": "",
    "uicon-error": "",
    "uicon-close": "",
    "uicon-checkmark": "",
    "uicon-android-circle-fill": "",
    "uicon-android-fill": "",
    "uicon-ie": "",
    "uicon-IE-circle-fill": "",
    "uicon-google": "",
    "uicon-google-circle-fill": "",
    "uicon-setting-fill": "",
    "uicon-setting": "",
    "uicon-minus-square-fill": "",
    "uicon-plus-square-fill": "",
    "uicon-heart": "",
    "uicon-heart-fill": "",
    "uicon-camera": "",
    "uicon-camera-fill": "",
    "uicon-more-circle": "",
    "uicon-more-circle-fill": "",
    "uicon-chat": "",
    "uicon-chat-fill": "",
    "uicon-bag-fill": "",
    "uicon-bag": "",
    "uicon-error-circle-fill": "",
    "uicon-error-circle": "",
    "uicon-close-circle": "",
    "uicon-close-circle-fill": "",
    "uicon-checkmark-circle": "",
    "uicon-checkmark-circle-fill": "",
    "uicon-question-circle-fill": "",
    "uicon-question-circle": "",
    "uicon-share": "",
    "uicon-share-fill": "",
    "uicon-shopping-cart": "",
    "uicon-shopping-cart-fill": "",
    "uicon-bell": "",
    "uicon-bell-fill": "",
    "uicon-list": "",
    "uicon-list-dot": "",
    "uicon-zhihu": "",
    "uicon-zhihu-circle-fill": "",
    "uicon-zhifubao": "",
    "uicon-zhifubao-circle-fill": "",
    "uicon-weixin-circle-fill": "",
    "uicon-weixin-fill": "",
    "uicon-twitter-circle-fill": "",
    "uicon-twitter": "",
    "uicon-taobao-circle-fill": "",
    "uicon-taobao": "",
    "uicon-weibo-circle-fill": "",
    "uicon-weibo": "",
    "uicon-qq-fill": "",
    "uicon-qq-circle-fill": "",
    "uicon-moments-circel-fill": "",
    "uicon-moments": "",
    "uicon-qzone": "",
    "uicon-qzone-circle-fill": "",
    "uicon-baidu-circle-fill": "",
    "uicon-baidu": "",
    "uicon-facebook-circle-fill": "",
    "uicon-facebook": "",
    "uicon-car": "",
    "uicon-car-fill": "",
    "uicon-warning-fill": "",
    "uicon-warning": "",
    "uicon-clock-fill": "",
    "uicon-clock": "",
    "uicon-edit-pen": "",
    "uicon-edit-pen-fill": "",
    "uicon-email": "",
    "uicon-email-fill": "",
    "uicon-minus-circle": "",
    "uicon-minus-circle-fill": "",
    "uicon-plus-circle": "",
    "uicon-plus-circle-fill": "",
    "uicon-file-text": "",
    "uicon-file-text-fill": "",
    "uicon-pushpin": "",
    "uicon-pushpin-fill": "",
    "uicon-grid": "",
    "uicon-grid-fill": "",
    "uicon-play-circle": "",
    "uicon-play-circle-fill": "",
    "uicon-pause-circle-fill": "",
    "uicon-pause": "",
    "uicon-pause-circle": "",
    "uicon-eye-off": "",
    "uicon-eye-off-outline": "",
    "uicon-gift-fill": "",
    "uicon-gift": "",
    "uicon-rmb-circle-fill": "",
    "uicon-rmb-circle": "",
    "uicon-kefu-ermai": "",
    "uicon-server-fill": "",
    "uicon-coupon-fill": "",
    "uicon-coupon": "",
    "uicon-integral": "",
    "uicon-integral-fill": "",
    "uicon-home-fill": "",
    "uicon-home": "",
    "uicon-hourglass-half-fill": "",
    "uicon-hourglass": "",
    "uicon-account": "",
    "uicon-plus-people-fill": "",
    "uicon-minus-people-fill": "",
    "uicon-account-fill": "",
    "uicon-thumb-down-fill": "",
    "uicon-thumb-down": "",
    "uicon-thumb-up": "",
    "uicon-thumb-up-fill": "",
    "uicon-lock-fill": "",
    "uicon-lock-open": "",
    "uicon-lock-opened-fill": "",
    "uicon-lock": "",
    "uicon-red-packet-fill": "",
    "uicon-photo-fill": "",
    "uicon-photo": "",
    "uicon-volume-off-fill": "",
    "uicon-volume-off": "",
    "uicon-volume-fill": "",
    "uicon-volume": "",
    "uicon-red-packet": "",
    "uicon-download": "",
    "uicon-arrow-up-fill": "",
    "uicon-arrow-down-fill": "",
    "uicon-play-left-fill": "",
    "uicon-play-right-fill": "",
    "uicon-rewind-left-fill": "",
    "uicon-rewind-right-fill": "",
    "uicon-arrow-downward": "",
    "uicon-arrow-leftward": "",
    "uicon-arrow-rightward": "",
    "uicon-arrow-upward": "",
    "uicon-arrow-down": "",
    "uicon-arrow-right": "",
    "uicon-arrow-left": "",
    "uicon-arrow-up": "",
    "uicon-skip-back-left": "",
    "uicon-skip-forward-right": "",
    "uicon-rewind-right": "",
    "uicon-rewind-left": "",
    "uicon-arrow-right-double": "",
    "uicon-arrow-left-double": "",
    "uicon-wifi-off": "",
    "uicon-wifi": "",
    "uicon-empty-data": "",
    "uicon-empty-history": "",
    "uicon-empty-list": "",
    "uicon-empty-page": "",
    "uicon-empty-order": "",
    "uicon-man": "",
    "uicon-woman": "",
    "uicon-man-add": "",
    "uicon-man-add-fill": "",
    "uicon-man-delete": "",
    "uicon-man-delete-fill": "",
    "uicon-zh": "",
    "uicon-en": ""
  };
  const defineMixin = (options) => {
    return options;
  };
  const version = "3";
  {
    formatAppLog("log", "at uni_modules/uview-plus/libs/config/config.js:5", `
 %c uview-plus V${version} %c https://ijry.github.io/uview-plus/ 

`, "color: #ffffff; background: #3c9cff; padding:5px 0;", "color: #3c9cff;background: #ffffff; padding:5px 0;");
  }
  const config$1 = {
    v: version,
    version,
    // 主题名称
    type: [
      "primary",
      "success",
      "info",
      "error",
      "warning"
    ],
    // 颜色部分，本来可以通过scss的:export导出供js使用，但是奈何nvue不支持
    color: {
      "u-primary": "#2979ff",
      "u-warning": "#ff9900",
      "u-success": "#19be6b",
      "u-error": "#fa3534",
      "u-info": "#909399",
      "u-main-color": "#303133",
      "u-content-color": "#606266",
      "u-tips-color": "#909399",
      "u-light-color": "#c0c4cc",
      "up-primary": "#2979ff",
      "up-warning": "#ff9900",
      "up-success": "#19be6b",
      "up-error": "#fa3534",
      "up-info": "#909399",
      "up-main-color": "#303133",
      "up-content-color": "#606266",
      "up-tips-color": "#909399",
      "up-light-color": "#c0c4cc"
    },
    // 默认单位，可以通过配置为rpx，那么在用于传入组件大小参数为数值时，就默认为rpx
    unit: "px"
  };
  const ActionSheet = {
    // action-sheet组件
    actionSheet: {
      show: false,
      title: "",
      description: "",
      actions: [],
      index: "",
      cancelText: "",
      closeOnClickAction: true,
      safeAreaInsetBottom: true,
      openType: "",
      closeOnClickOverlay: true,
      round: 0,
      wrapMaxHeight: "600px"
    }
  };
  const Album = {
    // album 组件
    album: {
      urls: [],
      keyName: "",
      singleSize: 180,
      multipleSize: 70,
      space: 6,
      singleMode: "scaleToFill",
      multipleMode: "aspectFill",
      maxCount: 9,
      previewFullImage: true,
      rowCount: 3,
      showMore: true,
      autoWrap: false,
      unit: "px",
      stop: true
    }
  };
  const Alert = {
    // alert警告组件
    alert: {
      title: "",
      type: "warning",
      description: "",
      closable: false,
      showIcon: false,
      effect: "light",
      center: false,
      fontSize: 14
    }
  };
  const Avatar = {
    // avatar 组件
    avatar: {
      src: "",
      shape: "circle",
      size: 40,
      mode: "scaleToFill",
      text: "",
      bgColor: "#c0c4cc",
      color: "#ffffff",
      fontSize: 18,
      icon: "",
      mpAvatar: false,
      randomBgColor: false,
      defaultUrl: "",
      colorIndex: "",
      name: ""
    }
  };
  const AvatarGroup = {
    // avatarGroup 组件
    avatarGroup: {
      urls: [],
      maxCount: 5,
      shape: "circle",
      mode: "scaleToFill",
      showMore: true,
      size: 40,
      keyName: "",
      gap: 0.5,
      extraValue: 0
    }
  };
  const Backtop = {
    // backtop组件
    backtop: {
      mode: "circle",
      icon: "arrow-upward",
      text: "",
      duration: 100,
      scrollTop: 0,
      top: 400,
      bottom: 100,
      right: 20,
      zIndex: 9,
      iconStyle: {
        color: "#909399",
        fontSize: "19px"
      }
    }
  };
  const Badge = {
    // 徽标数组件
    badge: {
      isDot: false,
      value: "",
      show: true,
      max: 999,
      type: "error",
      showZero: false,
      bgColor: null,
      color: null,
      shape: "circle",
      numberType: "overflow",
      offset: [],
      inverted: false,
      absolute: false
    }
  };
  const Button = {
    // button组件
    button: {
      hairline: false,
      type: "info",
      size: "normal",
      shape: "square",
      plain: false,
      disabled: false,
      loading: false,
      loadingText: "",
      loadingMode: "spinner",
      loadingSize: 15,
      openType: "",
      formType: "",
      appParameter: "",
      hoverStopPropagation: true,
      lang: "en",
      sessionFrom: "",
      sendMessageTitle: "",
      sendMessagePath: "",
      sendMessageImg: "",
      showMessageCard: false,
      dataName: "",
      throttleTime: 0,
      hoverStartTime: 0,
      hoverStayTime: 200,
      text: "",
      icon: "",
      iconColor: "",
      color: "",
      stop: true
    }
  };
  const Calendar = {
    // calendar 组件
    calendar: {
      title: "日期选择",
      showTitle: true,
      showSubtitle: true,
      mode: "single",
      startText: "开始",
      endText: "结束",
      customList: [],
      color: "#3c9cff",
      minDate: 0,
      maxDate: 0,
      defaultDate: null,
      maxCount: Number.MAX_SAFE_INTEGER,
      // Infinity
      rowHeight: 56,
      formatter: null,
      showLunar: false,
      showMark: true,
      confirmText: "确定",
      confirmDisabledText: "确定",
      show: false,
      closeOnClickOverlay: false,
      readonly: false,
      showConfirm: true,
      maxRange: Number.MAX_SAFE_INTEGER,
      // Infinity
      rangePrompt: "",
      showRangePrompt: true,
      allowSameDay: false,
      round: 0,
      monthNum: 3
    }
  };
  const CarKeyboard = {
    // 车牌号键盘
    carKeyboard: {
      random: false
    }
  };
  const Cell = {
    // cell组件的props
    cell: {
      customClass: "",
      title: "",
      label: "",
      value: "",
      icon: "",
      disabled: false,
      border: true,
      center: false,
      url: "",
      linkType: "navigateTo",
      clickable: false,
      isLink: false,
      required: false,
      arrowDirection: "",
      iconStyle: {},
      rightIconStyle: {},
      rightIcon: "arrow-right",
      titleStyle: {},
      size: "",
      stop: true,
      name: ""
    }
  };
  const CellGroup = {
    // cell-group组件的props
    cellGroup: {
      title: "",
      border: true,
      customStyle: {}
    }
  };
  const Checkbox = {
    // checkbox组件
    checkbox: {
      name: "",
      shape: "",
      size: "",
      checkbox: false,
      disabled: "",
      activeColor: "",
      inactiveColor: "",
      iconSize: "",
      iconColor: "",
      label: "",
      labelSize: "",
      labelColor: "",
      labelDisabled: ""
    }
  };
  const CheckboxGroup = {
    // checkbox-group组件
    checkboxGroup: {
      name: "",
      value: [],
      shape: "square",
      disabled: false,
      activeColor: "#2979ff",
      inactiveColor: "#c8c9cc",
      size: 18,
      placement: "row",
      labelSize: 14,
      labelColor: "#303133",
      labelDisabled: false,
      iconColor: "#ffffff",
      iconSize: 12,
      iconPlacement: "left",
      borderBottom: false
    }
  };
  const CircleProgress = {
    // circleProgress 组件
    circleProgress: {
      percentage: 30
    }
  };
  const Code = {
    // code 组件
    code: {
      seconds: 60,
      startText: "获取验证码",
      changeText: "X秒重新获取",
      endText: "重新获取",
      keepRunning: false,
      uniqueKey: ""
    }
  };
  const CodeInput = {
    // codeInput 组件
    codeInput: {
      adjustPosition: true,
      maxlength: 6,
      dot: false,
      mode: "box",
      hairline: false,
      space: 10,
      value: "",
      focus: false,
      bold: false,
      color: "#606266",
      fontSize: 18,
      size: 35,
      disabledKeyboard: false,
      borderColor: "#c9cacc",
      disabledDot: true
    }
  };
  const Col = {
    // col 组件
    col: {
      span: 12,
      offset: 0,
      justify: "start",
      align: "stretch",
      textAlign: "left"
    }
  };
  const Collapse = {
    // collapse 组件
    collapse: {
      value: null,
      accordion: false,
      border: true
    }
  };
  const CollapseItem = {
    // collapseItem 组件
    collapseItem: {
      title: "",
      value: "",
      label: "",
      disabled: false,
      isLink: true,
      clickable: true,
      border: true,
      align: "left",
      name: "",
      icon: "",
      duration: 300,
      showRight: true
    }
  };
  const ColumnNotice = {
    // columnNotice 组件
    columnNotice: {
      text: "",
      icon: "volume",
      mode: "",
      color: "#f9ae3d",
      bgColor: "#fdf6ec",
      fontSize: 14,
      speed: 80,
      step: false,
      duration: 1500,
      disableTouch: true
    }
  };
  const CountDown = {
    // u-count-down 计时器组件
    countDown: {
      time: 0,
      format: "HH:mm:ss",
      autoStart: true,
      millisecond: false
    }
  };
  const CountTo = {
    // countTo 组件
    countTo: {
      startVal: 0,
      endVal: 0,
      duration: 2e3,
      autoplay: true,
      decimals: 0,
      useEasing: true,
      decimal: ".",
      color: "#606266",
      fontSize: 22,
      bold: false,
      separator: ""
    }
  };
  const DatetimePicker = {
    // datetimePicker 组件
    datetimePicker: {
      show: false,
      popupMode: "bottom",
      showToolbar: true,
      value: "",
      title: "",
      mode: "datetime",
      maxDate: new Date((/* @__PURE__ */ new Date()).getFullYear() + 10, 0, 1).getTime(),
      minDate: new Date((/* @__PURE__ */ new Date()).getFullYear() - 10, 0, 1).getTime(),
      minHour: 0,
      maxHour: 23,
      minMinute: 0,
      maxMinute: 59,
      filter: null,
      formatter: null,
      loading: false,
      itemHeight: 44,
      cancelText: "取消",
      confirmText: "确认",
      cancelColor: "#909193",
      confirmColor: "#3c9cff",
      visibleItemCount: 5,
      closeOnClickOverlay: false,
      defaultIndex: []
    }
  };
  const Divider = {
    // divider组件
    divider: {
      dashed: false,
      hairline: true,
      dot: false,
      textPosition: "center",
      text: "",
      textSize: 14,
      textColor: "#909399",
      lineColor: "#dcdfe6"
    }
  };
  const Empty$1 = {
    // empty组件
    empty: {
      icon: "",
      text: "",
      textColor: "#c0c4cc",
      textSize: 14,
      iconColor: "#c0c4cc",
      iconSize: 90,
      mode: "data",
      width: 160,
      height: 160,
      show: true,
      marginTop: 0
    }
  };
  const Form = {
    // form 组件
    form: {
      model: {},
      rules: {},
      errorType: "message",
      borderBottom: true,
      labelPosition: "left",
      labelWidth: 45,
      labelAlign: "left",
      labelStyle: {}
    }
  };
  const GormItem = {
    // formItem 组件
    formItem: {
      label: "",
      prop: "",
      rules: [],
      borderBottom: "",
      labelPosition: "",
      labelWidth: "",
      rightIcon: "",
      leftIcon: "",
      required: false,
      leftIconStyle: ""
    }
  };
  const Gap = {
    // gap组件
    gap: {
      bgColor: "transparent",
      height: 20,
      marginTop: 0,
      marginBottom: 0,
      customStyle: {}
    }
  };
  const Grid = {
    // grid组件
    grid: {
      col: 3,
      border: false,
      align: "left"
    }
  };
  const GridItem = {
    // grid-item组件
    gridItem: {
      name: null,
      bgColor: "transparent"
    }
  };
  const {
    color: color$3
  } = config$1;
  const Icon = {
    // icon组件
    icon: {
      name: "",
      color: color$3["u-content-color"],
      size: "16px",
      bold: false,
      index: "",
      hoverClass: "",
      customPrefix: "uicon",
      label: "",
      labelPos: "right",
      labelSize: "15px",
      labelColor: color$3["u-content-color"],
      space: "3px",
      imgMode: "",
      width: "",
      height: "",
      top: 0,
      stop: false
    }
  };
  const Image = {
    // image组件
    image: {
      src: "",
      mode: "aspectFill",
      width: "300",
      height: "225",
      shape: "square",
      radius: 0,
      lazyLoad: true,
      showMenuByLongpress: true,
      loadingIcon: "photo",
      errorIcon: "error-circle",
      showLoading: true,
      showError: true,
      fade: true,
      webp: false,
      duration: 500,
      bgColor: "#f3f4f6"
    }
  };
  const IndexAnchor = {
    // indexAnchor 组件
    indexAnchor: {
      text: "",
      color: "#606266",
      size: 14,
      bgColor: "#dedede",
      height: 32
    }
  };
  const IndexList = {
    // indexList 组件
    indexList: {
      inactiveColor: "#606266",
      activeColor: "#5677fc",
      indexList: [],
      sticky: true,
      customNavHeight: 0,
      safeBottomFix: false
    }
  };
  const Input = {
    // index 组件
    input: {
      value: "",
      type: "text",
      fixed: false,
      disabled: false,
      disabledColor: "#f5f7fa",
      clearable: false,
      password: false,
      maxlength: 140,
      placeholder: null,
      placeholderClass: "input-placeholder",
      placeholderStyle: "color: #c0c4cc",
      showWordLimit: false,
      confirmType: "done",
      confirmHold: false,
      holdKeyboard: false,
      focus: false,
      autoBlur: false,
      disableDefaultPadding: false,
      cursor: -1,
      cursorSpacing: 30,
      selectionStart: -1,
      selectionEnd: -1,
      adjustPosition: true,
      inputAlign: "left",
      fontSize: "15px",
      color: "#303133",
      prefixIcon: "",
      prefixIconStyle: "",
      suffixIcon: "",
      suffixIconStyle: "",
      border: "surround",
      readonly: false,
      shape: "square",
      formatter: null
    }
  };
  const Keyboard = {
    // 键盘组件
    keyboard: {
      mode: "number",
      dotDisabled: false,
      tooltip: true,
      showTips: true,
      tips: "",
      showCancel: true,
      showConfirm: true,
      random: false,
      safeAreaInsetBottom: true,
      closeOnClickOverlay: true,
      show: false,
      overlay: true,
      zIndex: 10075,
      cancelText: "取消",
      confirmText: "确定",
      autoChange: false
    }
  };
  const Line = {
    // line组件
    line: {
      color: "#d6d7d9",
      length: "100%",
      direction: "row",
      hairline: true,
      margin: 0,
      dashed: false
    }
  };
  const LineProgress = {
    // lineProgress 组件
    lineProgress: {
      activeColor: "#19be6b",
      inactiveColor: "#ececec",
      percentage: 0,
      showText: true,
      height: 12
    }
  };
  const {
    color: color$2
  } = config$1;
  const Link = {
    // link超链接组件props参数
    link: {
      color: color$2["u-primary"],
      fontSize: 15,
      underLine: false,
      href: "",
      mpTips: "链接已复制，请在浏览器打开",
      lineColor: "",
      text: ""
    }
  };
  const List = {
    // list 组件
    list: {
      showScrollbar: false,
      lowerThreshold: 50,
      upperThreshold: 0,
      scrollTop: 0,
      offsetAccuracy: 10,
      enableFlex: false,
      pagingEnabled: false,
      scrollable: true,
      scrollIntoView: "",
      scrollWithAnimation: false,
      enableBackToTop: false,
      height: 0,
      width: 0,
      preLoadScreen: 1
    }
  };
  const ListItem = {
    // listItem 组件
    listItem: {
      anchor: ""
    }
  };
  const {
    color: color$1
  } = config$1;
  const LoadingIcon = {
    // loading-icon加载中图标组件
    loadingIcon: {
      show: true,
      color: color$1["u-tips-color"],
      textColor: color$1["u-tips-color"],
      vertical: false,
      mode: "spinner",
      size: 24,
      textSize: 15,
      text: "",
      timingFunction: "ease-in-out",
      duration: 1200,
      inactiveColor: ""
    }
  };
  const LoadingPage = {
    // loading-page组件
    loadingPage: {
      loadingText: "正在加载",
      image: "",
      loadingMode: "circle",
      loading: false,
      bgColor: "#ffffff",
      color: "#C8C8C8",
      fontSize: 19,
      iconSize: 28,
      loadingColor: "#C8C8C8",
      zIndex: 10
    }
  };
  const Loadmore = {
    // loadmore 组件
    loadmore: {
      status: "loadmore",
      bgColor: "transparent",
      icon: true,
      fontSize: 14,
      iconSize: 17,
      color: "#606266",
      loadingIcon: "spinner",
      loadmoreText: "加载更多",
      loadingText: "正在加载...",
      nomoreText: "没有更多了",
      isDot: false,
      iconColor: "#b7b7b7",
      marginTop: 10,
      marginBottom: 10,
      height: "auto",
      line: false,
      lineColor: "#E6E8EB",
      dashed: false
    }
  };
  const Modal = {
    // modal 组件
    modal: {
      show: false,
      title: "",
      content: "",
      confirmText: "确认",
      cancelText: "取消",
      showConfirmButton: true,
      showCancelButton: false,
      confirmColor: "#2979ff",
      cancelColor: "#606266",
      buttonReverse: false,
      zoom: true,
      asyncClose: false,
      closeOnClickOverlay: false,
      negativeTop: 0,
      width: "650rpx",
      confirmButtonShape: "",
      contentTextAlign: "left"
    }
  };
  const color = {
    primary: "#3c9cff",
    info: "#909399",
    default: "#909399",
    warning: "#f9ae3d",
    error: "#f56c6c",
    success: "#5ac725",
    mainColor: "#303133",
    contentColor: "#606266",
    tipsColor: "#909399",
    lightColor: "#c0c4cc",
    borderColor: "#e4e7ed"
  };
  const Navbar = {
    // navbar 组件
    navbar: {
      safeAreaInsetTop: true,
      placeholder: false,
      fixed: true,
      border: false,
      leftIcon: "arrow-left",
      leftText: "",
      rightText: "",
      rightIcon: "",
      title: "",
      titleColor: "",
      bgColor: "#ffffff",
      titleWidth: "400rpx",
      height: "44px",
      leftIconSize: 20,
      leftIconColor: color.mainColor,
      autoBack: false,
      titleStyle: ""
    }
  };
  const NoNetwork = {
    // noNetwork
    noNetwork: {
      tips: "哎呀，网络信号丢失",
      zIndex: "",
      image: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAASwAAAEsCAYAAAB5fY51AAAAAXNSR0IArs4c6QAAAERlWElmTU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAA6ABAAMAAAABAAEAAKACAAQAAAABAAABLKADAAQAAAABAAABLAAAAADYYILnAABAAElEQVR4Ae29CZhkV3kefNeq6m2W7tn3nl0aCbHIAgmQPGB+sLCNzSID9g9PYrAf57d/+4+DiW0cy8QBJ06c2In/PLFDHJ78+MGCGNsYgyxwIwktwEijAc1ohtmnZ+2Z7p5eq6vu9r/vuXWrq25VdVV1V3dXVX9Hmj73nv285963vvOd75yraeIEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQaD8E9PbrkvRopSMwMBBYRs+5O/yJS68cPnzYXel4tFP/jXbqjPRFEAiCQNe6Bw/6gdFn9Oy9Q90LLG2DgBBW2wyldIQIPPPCte2a5q3jtR+4ff/4wuBuXotrDwSEsNpjHKUXQODppy+udYJMEUEZgbd94DvnNwlA7YGAEFZ7jOOK78Xp06eTTkq7sxwQhmXuf/754VXl4iSstRAQwmqt8ZLWlkHg0UcD49qYfUjXfLtMtOZ7npExJu4iqZWLl7DWQUAIq3XGSlpaAYHD77q8xwuCOSUoXw8Sl0eMux977DGzQjES3AIICGG1wCBJEysj8PXnz230XXdr5RQFMYbRvWnv6w8UhMhliyGwYghr4Pjg3oEXL34ey9zyC9tiD2ml5h47dr1LN7S6CMjz/A3PvHh1Z6UyJby5EVgRhKUe7Kz/JU0LfvrJo5f+Y3MPibSuFgQGBgasYSd9l6GDsup0WS/T/9RTp9fXmU2SNwECdQ92E7S57iaMeJnPQLK6ixkDLfjlb7546RfrLkQyNBcC3dsP6oHWMd9G+V3JgwPHh7rnm1/yLQ8CbU9Y33zp0j+nZFUMb/DHmB7+SHGY3LUKAk8cObtD00xlHDrfNge+Z2ozU3c9dvx4Yr5lSL6lR6CtCWvg6OAPw9z538ZhhZRl6XrwhW8du1KX/iNejtwvPQIDR8+vSRqJ/obU7GupjdNdh2gW0ZDypJBFR6BtB2rg2OVtuub9JcmpHIpBoK1xfffLzx4f7C0XL2HNiYDp6bs9z23Ypn1fC1Y/9PCFDc3ZW2lVHIG2JKzTp4Ok7nv/G6Q054MIvda+bNb74pEgKGtwGAdL7pcfAa8vOKEZ2kyjWuLr7uDh+/qvN6o8KWdxEWhLwroyeek/g4zuqwU6kNrhyZcu/UktaSXN8iNwuL9/RuvVXtJ9PbPQ1vhmcP6t9+47u9ByJP/SIdB2hDVw9MJHQFYfrQdCph84evFX68kjaZcPAZJWwjMXRFpJ2zr91tfuvrh8vZCa54NA2xGWrunvmg8QWCJ/N4ir7fCYDxatkOeBB7an501agXbygVdvv9IK/ZQ2FiPQdi9osGbH+zRNf7y4m9Xu9Me7N9nv0HXdr5ZS4psHgXpJC9P/wDRTx0Vn1TxjWG9LGrbaUm/Fi5meSvcrkxf/Cg/ow9XqAUk91v3qHT97r6471dJKfHMi8Oyzgx1Z03t1YAQVT2MwgsC3u+yXHzi0faQ5eyGtqgWBtpOw2Ol9+/TM+sTOn8L08MtzgQCy+tOHXr3jA0JWc6HU/HF5Scssr4jXcYqfP6V/T8iq+ceyWgvbUsKKOn38eJAYyl56TAuCEr2WYei//9Crd/5GlFb81kdASVopSFrerKRlaoZj9HR+700H10+0fg+lB21NWBxe2lhNHsUpDZr27mi4dV379R9+za4/iO7Fbx8ECknLCPTsTDJ17O33bJpqnx6u7J60PWFxeAcCbMV56dJfQKf1bkMLfuGh1+76zMoe9vbuPUnLsb2DtmOe5HSxvXsrvWtLBEhaTx29+Ma27Jx0ShAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQaEsEVoQdVluO3BJ06ptHL34b1XRjp4Ch6Rq24+kmjG4Nwwg+9uA9u/73EjRBqhAEihAoe3xwUQq5WTYEzp0b3ZnV/Ncf6O/9AvY9wlh/6dy3X7ncN512Zw9BVLXjuAP4np44vnQtkZoEgVkEhLBmsWiKqwsXpjbPBOn3gRfenwnc+7GBe+zsjclvonFDS9nA9Iy/u3x9+vAP3735VPk4CRUEFhcBIazFxbfm0k9fHD7k+v4nQFaPQIrx8Gmyx/GJ0J/t7ez7mw0b9MmaC2pQQgh0/ZSm4g5TwueWWtqLt0HuVy4CQljLPPYnB0depTn+b3t+8B4t0AdBUv93h2H9xc6da0aXs2m+r1WQsLRnl7NdUvfKRkAIa5nG//r1oGtsZvjTgev/kqYHF/TA+AXoqv4npJemOEiQU1Eo2l+G0movBK1UBBPU7s9E1+ILAkuNgKwSLjXiqO/khVtvARH8dxDBRkMzPrF/V+9/BlG5y9CUqlXinHv9mRPXtvuus88L9H3JPv2zD2yXExCqAicJBIFWRwAvv3Xqwq0/Pnn+lv/K+ZvfPH3p9p5W75O0fxaBp793ce3AwIDMWmYhafiVgNtwSMsXeHp4eNXJC8Nf0PAdRCiuf/XgrnWUqsqotcvnl9DmRkCdweX4b9N7+m/ih+mbMraLM14yJVwcXItKpT1VRve+ArC3Qqn+3gM7132jKEGZm6tXg86J7OhDfuA/iHwPUpfUZSfu2L59tXxEoQxeyxkEgjKeOnLxHb4RqC+NY5H3+2953d4XlrNN7Vq3ENYij+yZwbG9jpt9GkBPQ5H9zgP9607OVeWp87cOQtn9zwJf+xDMNFfj+jryPqXpxj8c2Nn7P+SXey70lidu4IXzb0DNB4tr9751+HV7zxSHyd1CERDCWiiCc+QPjUCnsaqmZ62O5IN7N/VUNP48ee7mAZDTf4Tt049iUG4Guv4ZfNLos9UIbo7qJWoJEHjy+bP7fNsoOcnW0A0/aacef8PdG28sQTNWTBVCWIs01OfPj66BpfqTmq732UnjgT1bei+Vq4pTv7HM8Ceg2/o1qLQug7T+FaaM3IqTLZdewpoHgYEjV9fphvOj+OShWa5V+CxvZtpzv/LwG/aNl4uXsPoRwI+4uEYjAJ2GmdG8L0FK2mYa+tsrkdXZy+P7x2ZuHdW14P+BLdank9q6Qwd3rf+ckFWjR6Tx5Q2cP58K9Jm3VCIr1ogt48lO237r3//96YofeG18y9q7RFklXITxPXV+5DchKb3ZDMy37Nu5tuxG4R9cHH6b42QfAzlds+3EPXu2rfrBIjRFilwkBIIR7SHoJDurFU89ZOd680Gke6JaWomvjoBIWNUxqivFD87fej0e0n8Fwvr0/t1rnyqX+QfnRz7g+8FX8Rv8vL3auF/IqhxKzR2WCPxXqKeq3krDTdj2ierpJEUtCIgOqxaUakwzNBR0D09yiqePHOjveyOkpxLr9VMXb73V97S/h3nDXx7Y2fdPkAYbncW1IgIDxy5vM7LZt/hgrnLtxyaBrJNxv/72N+6tuNhSLp+EVUZACKsyNnXHvHL+1qcgNf2KbSXu2bt9dcmS9qlzo/fARgcmCtpzB3b1/Vg5QiuslLowENyDWDn8cSjl98PgdBviu03N+rl9/WufLEwr18uDwLdevLTF1YK3xnVZ2HI1bUxrT7z5zTuXdRP78qCyeLUKYTUI25OXbm4JPO00TBj+6I7+db8ZL3ZwMOiYdG4dA1lN9HWte2iuI2NAVPapC8O/CGPR34Ip/AZIbIMo7yX8G9QMbcS09P+2b1vf5XgdrXaPfiYns9oeLLEd8D1/B7Dp0E1jGP042pXQj7RKf546cmGzp+tv1TRf6YQD35/QO3seP3xow5IfC9QqmM23naJ0ny9ysXwgq98BWc0kVhv/Nhalbqe8kd/Fr8MOSEr3zEVWrwyO3I29hl+E9LUHGf+nAXI6sGPdd8uV2YphIKnE5IyL6bLxk7cn3bdkHHefrpvJAExMZ1uBZmqeNzXtfzUzk/m/ens7LjV7Px+8d9e1579/44l0duZtge+Np5zEEw8c2pBu9na3YvtEwmrAqNE8IZvNHsep5//yjl3r/0O8yFOXbv0QCO05gP0JGIL+fjw+uj91YeRh/Dp/PtCDM7Zpfmjvjt6Xo7hW9ycmJjaYduf7Hdf/8HTGfa3rG9rYxLSWnsloPg7fijZV8oFM2Ja2a9t6EJd7bCztvHP7us4rrdD/r3/7ct9I99jEI4cOiQ3dIg2YEFYDgOUJDFj1e8TqX7cT4kImXuQr5279A4DeBEX8ayvprU4N3rovcALot/TH13T0fXDTJn0qXk4r3k9OTm4y7a6PzjjORzOOvn1kbEqbnEprPhRzwAKzwFLHk05hv6Yd6N+o3R6beG50aPSdr3qV6IJKkVp5ITIlXOCYn4Yexr0w/DO6YXymHFlR0e5r7tsM3fxgJbI6fW1ivTeT+SsYmr54cFff+5Cu5X+hb94Merp6/J/PusGvTE6724eGJ7RpSFOkKPCUZvBPBccoHBet3Rwe13rX9tw/PjXzZ5hKvr8SfhWKkeA2REAIa4GD6p0feRdWBnvxjv2PckVhVfBf4A29uG/X2i+Ui2eYn8n8NryuDr3jPfWSFV5k44UT137eshIP2K7/64cObbheqZ6lCp+Ydt8TBO7vTM5od1+/NR4SFVhoLpKKt410lnE8LTMzo3V2dLznxLkhYgQ9obiVjEDln7mVjEodfYcpw+MAsftg/7qSDbAnb97sCSb0Yei2fqOcbovVqKNnNO8HmAE9Cv3Wp+uoWjt27HpXNqH9WTKR+kBHKqEFbvo5y3N/avfu4g23R45f3WGa1k9ZicTd0zPTf/f6O7f8dT311Jp2fHzmgJlI/N70jPPe4bEZ6Kg4qw0lqlrLiNKBiLWerpTW25PUbkPXZViW62ecHz+4d8PXojTirzwEyhq8rTwYFtRjvpX/rlwJ+iSXugPbMuyKBOHo3geRJtuT7PujcmVUCuPJlhnL/9NUqvMD2eyM5sxMaIlE4n7XML907tyNjcxHQjty4sZv66Z1xEok/xNW5n4uZSf+8sT5m++vVO58wkEu5sR09pd9w/rWyET2vReujiqygrSopn/zKZN5qMeirotKeTyolm7p/+X06Wvr51ue5Gt9BISwFjiGsLl6N6SrvylXDNTK70D4mX071pwtF88w6Jd/DG/1E1u26NOV0pQL71y3/8PJVOcHMzPTWkcCH2YGOaTTaS2RTN6f1fQvvvDK1bdnbO2JZCr1SeRfn05Pa1PTU0gXJBKW+ecnzlxvCGndhFQ1NRP8bcY1/vjS9bF1V26MwHwsVKiXa3etYVw1TNhYJ3TDjQCO42jJVMcez7J+t9YyJF37ISCEtahjGjxkGDr2DJZ31D8h5vUQJL5RPkXlUMM07u3qSGidICvkzzuSlmlZb0olrK9hD9v9JCrPC196JoPMAolFg6CV+PPj54YeyWecx8Vk2v1Q0rSfhFT18LnBmzBRyNalp5qrSuq7kiAsh4SFa7oZ9M0wzI+cPHOjZPo9V1kS1z4ICGEt4lhiCvZrSa2jol7qzPXJPk6nIGbVbWfUvcr7hO9MP97ZVXpggOu6ajplYStj7l1XvbRMXbPAbp6HzSSBlkraNknrvfVCcPt2sHYi7f3pTDb47KUbYxuvKqkKpYBXKBnV869c3WgbDEixAck0FGFFfEzJzbIsO9C1TyrcymWWsLZGIHoW2rqTzdo5dXyykz0NC8l779i5vu4zwM+eHVntGP5jqVTq/6AkVc5NZ3wNH2lVxNWZNIukMSjiNd9z0+CHp5DXAdX4SAg203w8GB5IATtODHzdK8C15kEjhXvNS9rWA11dnfcMDY9prscss48RySakrOLWqODCoIKAgkuVgsS0urtD60haeV1YYVbbtjUn6/74HXvW/11huFy3PwKzT1r797Upe3jq4sib9u9Y+wxe+vh7W1N7jx49v6ZzbffnQD4/Cj1Pfjx54XiBls6GVuTUc9mQsOIO9mPQFdkIRlz4fy5JLm2ZMOqTcJaXIqpcqnixVe+rdbZ3dbc2OT0D0wZIibHSksmklslknvx+//q3PiKnXcTQae/b+LPQ3r1t0969cOL6G7o6E09qgZegdMJBpVQ1DbKCpyUt6oPKz/4NEJalCAuZFIuEVBJd+jgLh4rvAiFqUVGkhJZMWFp3Z0obGSu/d5gSnWmavuO6h+/cvYHSobgVgoAYjrb4QPMUiGtj1/79jBMkLBwiTlMASlYzTkhWCJyTrGAyMOFkst/BoYMmuIIyGJYcMXMMdNwHPhYN1qWS1t6ZLGaKZL8yzFXTr15BooLLMugHMBRNKgW+It8y9TEcJGt4rvcRFCCEVQbFdg0Swmrxkb0+cf2XOzq73kgdFieEXF2jdEUJKQH6SVWQrNjtZDKlpTPp38U58iUbthk/Ph7sN6zg/xudSGvD4xkq6otcnnjyF0XRRTflkyC0IIJE1JG0QbqGNpMNp5xFhRTcZDNoj66988SFm5vv3LX+WkGUXLYxAuXnCW3c4XbqGs9hwjv+a9lsuN+ahOJSCoLjNDAFvVUll0p1aNPp6adTweSflEszPO48oFn+4yOTmR+6enOshKyYhzWpf/jDuuf6x2aV/qNRaPG/1d0gUXWCA0uu7GhMmkqmerEc8KOVU0lMuyFQ+Ylut562YX9Sncmf7Ojo3BDZWbGLtMkiUVXSWTFNuMqWuYG530f7+/tnGFboxsfdd9mm8XdDo9O7rg6NFq0CFqZr5DWlK9qV0fZqGvZchSuPlevB2VmG/hOV4yWm3RAQwmrhEcW64qu4ykfJho52Vp3J8quBYQooqWDKADftBd6HD+5efyoKj/zR8ew/hWXY56/cnFh7a3RCTTGjuMX0SVB9qzu1qfQM+jO3dBW1g6uVSHv/qVNX10Vh4rc3AkJYLTy+WA/8ou9kJjo7bOh+DLVFZ64TEbCyBktxI5PJZj56R//Gx+NdH5vM4vuI+p8NXh9LjU1iw3EZhXc8TyPuuV9wDaaCfBjTM06N0hVWQmHBDzvSDZ5tvqYR7ZAymh8BIazmH6OKLbzv0KZvJEz3ZzEFnEolaEtV2XEaCLKadrIz//TQnk1/EU85NuH8th8Yf4j9gMZUOrNkZEVZCnsbtTU9KW18GqcKFyjh420sd2+j33pg3F8uTsLaDwEhrBYf04O7N/2t7/o/C2FoGnsIy/YGlvAwSfCvZzLOe+8oR1ZT3u/5uvHJC9dGtJlMrfqjslXVHwjpat2aLi2rjFFLjUSrFUjlO0juddXSSXx7ICCE1QbjiHO0/hofbPgwpnDTOR2V6hWNQqGUx34890noet5yaO+Gko3Y45PO7/uB/lvnrwxrWdha1absbgxo1FWtwplXqYSJY5Nn5lU3bLHQmGA/yko0plVSSjMjIITVzKNTR9sO7dv8RSeb/T9BWmMkKv4D+YzBXuljV7yxd+zfte6VeHGKrHTz4+cv38JWmyUmKzSGG5z7VndoE7kz3uPtq+Welvhwm39weVjOyaoFsBZPI4TV4gNY2Pw79mz8KyebeRIH+VEZTaX0sf27+v794TKmCxNTzr/2NOPj5wZBVjjdYSklq6jN69dyKuhqmWztivYob+RTSkPbe/xMdlMUJn77IiCE1W5jq+s4dYEO6mzsYAmvi/+CrH7LDYxPcBq4HGTFVcG1ULLT5orS1ULIkoSFI2cMHKG8obiXcteOCAhhtdmo6gaOh4EWWlkyYU9gvHswXfgV19d/7+LVkSWfBrItJJhObL/p7elQR8fUZnEV70XxPc01sM+xrzhU7toRgZIHuh07uZL6xA3LBaYB+Ar8rBsfz34YX1j+D5eu317QNGy2xPquSE4mDuXb2IujY2AgytNE67RiKFshzuwCR5s9ZSMlsK0QEMJqq+GkBKOF5yFzRoidK5BoFCeMjM/8mG+a//Xy0Li55KYLBRiTrGjwOQ1br4VMBQuKVJeQKVPxMLlvPwSEsNpsTEECmBLSgbHUpwD1YGwse59l2p+9fmuig4fiNZIowrqq/6Xeqm9Vh9JbjcOKvqFtACX7gV8kTVZvkaRoRQSEsFpx1OZoM2iKxxuHLtDcsZlgLzYZfv7m7XSv+r7fIm234XSP/8o5ktWqzqSyZr89PoXPYDTYkZvziw0NLluKayoEyq4iNVULpTF1IaDjHHZmoAW4aep9geN8fiLt998cGYdtVp7K6iqzXGJFUCAi7jdkuapsBJKcPBwgyP8YRyV7B04Q3dDbpY3jg6gupoMNla5U41BbUN9n0sr1ScKaHwEhrOYfo7paCAW0WiWknihhW/0Tabf/6tDtxpIVSIhGnz1dSXUkDL8fSHKi4/lWPId9Kp3Vxqegp8J/m9f14D6DQ/nmb281FwgkZ1Dj7bnSSFx7ICCE1R7jmO8FJJr8jCvjeNrIxFjDJBpKVaSlXhwDw384MyucBoLAGEfHI5ptO6n1YAq4FjorH9IWjUOnFlF3pj62aui3whbI33ZGQAir/UY3XCVEvzgdw/8NcSyGUhSlpVWQrFg2p39xp0JYLyIohaXxdZ2FGofG6yi85/QS32F0Asu8URgu1+2JgCjd22xcsVElPC85169Gaa1YTkRWJKpSqooBiQQzONvq9sRULKKxtzzAEJw1api2EFZjoW3K0oSwmnJY5tcoSD09HanEDztubnfO/IopyUWC6sUmZUpW5aSqkgwgK04DxxaZrFivacCaIdAuH9zaM1rSDgloOwSEsNpoSMenvU93dXb+EE5taFivKElRqd67qrNmsqIF+yjMF/i56MV2JqadYKxXMDXM6+4Wu04pf/kQEMJaPuwbWvPticwj4Il/NnTrdl7JrqaDC5wTUle1GmdWWVCw1+JotjA6PgnThsIdQrXknF8arkJi/+R355dbcrUaArU9ha3WqxXW3tHR9C5dN//T9eEJ3aGdUwP7T0V7F86Mr0VW4mF6o2NTS/ilaB2HDmb8wA2+08AuS1FNjIAQVhMPTi1NgwRkGKbxRxMz3uaJSRzVUkumOtLwo6Zc7aOkVdEhynN9NQ1cyuNqeEqD67mX9TXGyxXbJhFthYAQVosP58S0909czfqJqzdGODVqaG/IUbCWr2p0yukfp4FUtDfeir1yl8IPUGjPHFy/fqJyKolpJwSEsFp4NEfT6Z3YBvOp8MvMc0hAi9hHNQ1cBrJil5TUZxhfXsTuSdFNhoAQVpMNSD3NMTzzU1PZYAM/ProYkg3UV5rHT8lXmA7SwnwEq4FLLVkRI04HM+n0LdvzvlEPZpK2tREQwmrR8ZucCd7hePr7rw2N5PfxLUZXON1zHKz4kb0KnIttP6Njk8tyaimbwXPrsW/yq3v3bhoqaJZctjkCQlgtOMCYCnU4GedTI+NpQ32XbxH7QOmKG5nzdIWZJz8HNkKygqI9TmSL2JSiovGVn0A39c8WBcpN2yMghNWCQ4zPc0HRbr6GEs6chJFnmfl3knZO4/hmII1B6fiFG9br0s6qAeXPp2WUrhzHeXH/jr6n5pNf8rQuAkJYLTZ2kK7Wul7w6zeGx9DyUsZovOodOizosTg1TM9k1Wogpa7lIisOF+w48E/7E5B1Y/cgtdizsBKbK6c1tNioT6X9n3MDcyePOo7OoJqrC6S0+ZIYV+GSOHxvc18PJCxXG4ed13I727axqTp9yk9rX1jutkj9S4+ASFhLj/m8axwdDdbgELxfGsLpoZyqVXPVU1QugVJUV0dC27p+FaaBWWxknq6ceAljTNMiAf/BoUMbJpewWqmqSRAQCatJBqKWZpgJ731Zx9pJM4aK0hXe5vlKVFEbKFlxs3PvqpSSqpbzKztRm+gnEkktnU6/2GFMfa4wXK5XDgJCWC0y1iAR6/Z49iOjY7C5qkG6mk+3SFQGlEP8FFdnygrNFqBsn1OxP5+K5pGHbcBhqhT8fqu/v39mHkVIljZAQAirRQYx7Wj3Zj3tddQjVVJ4l50CMjHe8mqOTJCCvmoTyIrENXx7Uinbm4Gs2PZUqkObnp76i0N7N36tWl8kvn0RaGnCGhgILKPn3B3+xKVXDh8+nPseX3sOlpt13+P4uonv71WeDqLr1ampFB8S1JrulNaHc9rTMxltcpofOeWns0rTLkeIZUHRnpm5YibMf7kc9UudzYNAyyrd8ZLpWvfgQT8w+oyevXeo++bBtaEtQd9s1/ffRsV3I6eDJCp+nourgH04UZQnhIYfWm1o8xdUGCU8/E/bil89sH3dlQUVJplbHoGWJaxnXri2HTvd1nEEcCBS3z++MLi75UejQgcmJjL92ax/gNJPo6QekhVXAbdvXI3D+XQ1Bcxiu02zTAEjKFIdHTQS/S8Hd2/4YhQm/spFoCUJ6+mnL651gkwRQRmBt33gO+c3teNQYin/oG6aKX5rcKEukqqoWN+Ij5vy81v8UATDG0WGC21jlJ96K6wKPpWd8H8jChN/ZSPQcoR1+vTppJPS7iw3bIZl7n/++eFV5eJaOczX9Z2YvM1LPxWpocBHKv8qHHdMqSphGUqqahaThfj40ITBcbLnsDj6oXvu2bS4n96JVy73TYtASxHWo48GxrUx+5Cu+XY5RH3PMzLGxF0ktXLxrRoGNVPPfNtOolIrgElLGYH2wbZqcipdIFVFlDbfGhqfj9bskCaHHS/7gTt3r73Y+BqkxFZFoKUI6/C7Lu/Bl1jmlKB8PUhcHjHufuyxx/g5lbZw+BL7bX4EoiZqyS0T0uM0j1+82QSl+ua+bhxj7GjD2LicwWkLzaarigbKsmDJ7gcTmezMBw/t3ixntUfAiK8QaBmzhq8/f26j77pbaxo3w+jetPf1B5D2RE3pmzyR4/nH+Mti4Wx1dUrCHO0lSVGqskFUnakkpn6mhu086jgYHkWTW3Wbo4Tli6L5gqYHE47vfeDufVv+YflaIjU3KwItIWEdO3a9Szc0ElDNDqcLbHjmxas7a87QxAnX9ljfxcr+Mzs29ykpi1O8iJjoR/cm5o7dnUl89LRLW93dyWmVIip+Kp7pmlWqIvQ8Mga9Gslm3Efu3LX+K008HNK0ZUSgplnGMrZPGxgYsIKeXa/TA61jPu0w0+7xBx/cd3M+eZspD0wbDgWm+RXP13cODY/jWGKuGAb48jG+agNpilbqlKZoWDqDY2AyjtNUlupzYZlKpXgaxIVMNv0zd+/d+uxcaSVuZSPQ/IT13TN34QRvZW81n6HSDdMLUqmjh9tgd//Fi8OHEl3JL3Z2dh3MzGA7XU664llVWRz/QhLjNYmsmaWp/DjCjqIDdlaZTOZZ1/A+fGj7hjP5OLkQBMog0NSE9cSRszuswNhdpt31BRnazM3U9IuPHDrUuG+419eChqU+cvzqjp7u5P9KJpMPpqc51Zv9QntLkFQBEqZluVCw/7nhaP9i376+8YIouRQEyiLQtIQ1cPT8GjOw7vE8tyFtxBrb2MBXdh579FF99g0vC0nzB548ebNHT2l/aFmJj1BPBYyav9EFLaQ+jdPAVNL8/pZ13a8qiJLLOhAAjvrTRy/d0enbF+69d0tzHFhWR/vnk7Rple6mp+9uFFkRGF8LVj/08IUN8wGp2fIcPLh+4sCu9R+F3ucj0MLf4vaVVnChqYWmdaQS2jpY2vd0djh86Vqh7c3Yxm8dudTPxaW0lrn7yJEjZW0Tm7HdC2lT0xKW1xecgHE3FDWNcb7uDh6+r/96Y0prjlIO7ur7TOD5b3ayzt9ylY0Gl83qKFXZsCXrXdOlrV3djf2LBr556JOshLDmMWhPPXV6vav5O5jVxYLUhNl3iIbV8yiqpbI0bQcP85C2Xu0l3dczC0XUN4Pzb71339mFltOM+Q/0rzu5f2fvu1zH+QDOt3uZ0pbVRMRFouJK5qqeTkhVqyBdtdUmhGV5JI4cudrpd5kHiyp3tTU/8s6r+4rC2vCmaQmLWJO0Ep65INJK2tbpt75298U2HLuiLh3oX/95L+0/kHUyvwTieiUJHVEimVzy1UKeWMqv2pCoKEVFRNXT1aHawnBx80eAZj7TwcxdAc5Gi5fiaNnNT37nCk4xaV/X1IRF2B94YHt63qQVaCcfePX2K+07fMU9U7qtHev+xE/7r3cc70O+6w1gxuV0dHZiusgvJS/O7IskRXLs6KCxqj+B26t9a3uUREWi4plbQlTFYzXvu+7tB3EIUGel/L6e3TNw5NS8zYAqldss4YvzBC9C7559drAja3qvDoyg6pwCP+KBZaVOPPjazS1vMLpQKE9fuPnawDB+EqehPwzWuAuSl8LPg90WVxhJJPWQCUmPBAWTBEz1TFUGpqO3wYYvIPgr2az35a2b1/50V6f1e1NTlVcvEzB0xRekj67usu5FmS2/crvQcaol/zeeObfTSOj91dIq28PxiaOHDx9quy8LtQxhcZBqIS0Dhkl2l/3yA4e2j1Qb2JUUD1Iyz1waOQib0vsxKXsAFvH3wMB0JySwtZC+DBPTN5BOCEnhrI1BuKe9l6tIzsVCiD6E0DOabrwI2elZ09aP7N3aNxjheXvK+a1OENa0EFYEyYL9rz072Ju03ZpNQKj7Xd899cKhNrA9LASvZTY/s9GcHoK0XsrakLS8UklLxyl+/rj+/Qfu2367sJNyTS7SuZfneO7ffweBGScu3NwAqWgrTvTc5jjBZmw87tMCfRXYKQWOgula4OiBOQUZ7DZuhrAGdQXxV0zPuCaGnkv3VPGHOpPw7+QPR62OM5HhdNddGOeX2kmCbSnC4mDlSStVTFr4eLljdHV+702vWz9R66Cu5HS5h5hmHvz3QiOxwJTRo2BGgY06dm7OVhewYGAY6s75oD+ZDs4JPY9JyqSCQ7ABqftd5VFM3/j2Ja4mtsWpJQSq6ZXu5UZTKeJnsHpohiYPRqBn04nkS2+CQWW59BK2dAjwS0Y4IHDz2ERWG8Gnwm7iK9W3sFmbvrqGPzw6gW8eTmvTM07XmTPX28KYd7EQ3rjnvv1QFHbPt3zT9DcMPHd+13zzN1s+/hC2rKOo7NjeQdsxT5LEWrYjbdLw05eHtwWe9jl0542u62HZHZIVpalY/yIlP5X3MHYddLLZfy4fmYiBhNuB509vw+rG3tKY+kOwGHLi7W/cS91jS7v4s9TSnZHGLx8CICH9lXNDX+zpWfXuycnaBV2e3e567nAm4973qv0bzy1fD5qr5oEB7KXt0u7B3Loh7yhWVfypbOalh9+wr6U3mbfklLC5Hi1pDRE4ef7Wj+EEiZ+amqpvJT2bzWjJRLIPR3n9riA5i4DZg720DSIrlsrvHXSZ9p7ZGlrzSgirNcetqVp9/vz5FJTqj6JRejTdq6eBMzNpHP9s//QrF4bvrydfO6f1JrCX1mvcXlo98Kembjotr3wXwmrnp36J+pYNeh5JdqRem83O77gxkpxtW3bgOZ/g1HKJmt3U1Rw+3D+zrc89aunagnWzpq6PdxujLz388L4F78tdbtCEsJZ7BFq8/sHBoMPX/I9hyrGgnuDUUZzrnnz7yQu3HlxQQW2Ued++fZmJ1e5LoPB5k5ZpWCPXz+08du+99zrtAI0QVjuM4jL2YcIZeh+2+9wF49MFtYJSlgmHE0g/JlLWLJQPg7RmhtyXsJ18eja0tivsXhj6xy9ve/mRR5TRcG2ZmjyViN9NPkDN3Dz1FW5z9XM4i+s1ME1YcFNpUIrVLHzJzHnwjl0bn1twgW1UwPHjxxPXpztejR0HFTc+F3YXRwxdfdM9W08D0zrs4wtLaM5rkbCac1xaolWOvurhZIPIih0OdVm2haNTfqUlAFjCRnJP4HBn+iUqz6tVa2nGpTe/etsP2o2s2G8hrGqjL/FlEQC5GHghfplSUSMdvwaEA/9+4vjpa3c2stx2KIsfUek2dr+EuXNF2xEjSJx98w/tbFt7NiGsdniSl6EPp84O3W/Z1oPzXRms1GRKWdCJdeCIlJ+vlGYlh997r+70+EPH8NHJEtLCauCph+7bmj81ox1xEsJqx1Fdij4Zxi9AT2KSYBrtslgxhOD2gWOyz7AstFzx6zFHj1mGobYUYAgC9cHge3ddK5uhjQKFsNpoMJeqK6+8cm0X6noXiWUxHA8WxAdWNyQM45HFKL8dyiRpueM7jllmMGpnjO+1w9fNaxmXxiogaqlR0jQdAkeOBPjczrnOiQ6jw88ESSOA6KT7iQzOHEvavu1pZsLQg4QPP/DdZG9Xx/vWrOr+mfR03SvtNffdxleAQIgvTzjBT0w409Mpu2faufZy+vDhw5WPMa25dEnYqggIYbXqyNXY7i/jCyvdfmaVb5hdVsLp9LJGp43j1/1A7/RdvdMwPRzEboRnLVHe9vEvL3eXBOB4ZMta22H+TiqV2LJQ26u5u6Bju44Z3J7O/Lvp6cwPmBanOwQ4uNHRTWMK21bSvh1Mm642nTWCtKkH07rnTE72aOO0XZq7bIltVQSEsFp15HLthg5J/+aJE12m3tVjOPYq1/dW4cTjHnwMYhXOce8xDd3y/PJW6OpMdsTRVy4iK/rKMR/jwvz825VIHFzT3fkx13UW/dnhRy3GJyeeHEs7n1XNibUPFvY6vtGDw5vV9w0Vofn81qGhZfDhi3HX8SfQ/3HPMse9CWcCX0gel2OIFJIt+2fRH7qWRaYJG85NxldGzV4tGayFSLQ24+q9ULyu9gJfMU5ELTn6wUISTl03NHz1KzyiJLqmX657OLLdSJgoXTO7cBxyN172blier4YCvBsFdSNXV2dC35tKJrbzfPfFdjwvC/qs9MSMxxNRsSqmT6LhUDQHE+jUBE7UnATXTuLsrRn01K2l/x6+qItiR3TNG8V59KNB0DGSfNXGUXwJY2Gm+osNhpSvEBDCasIHgVLTt75/aQ0MnXpBNb2QgNYEntfr4wu/nBYpKQLtxtdwAh0SBX3VDe7nM/Ha5vf1Fb/CURS2bCTAWWuxR229qRsbQQQbUed61LfW14JVKKsTJ5sk8WUcHbtlNANyTOhgcmAGKH7p3m1FWpqtuZCu+LByVdKHVMjpKEQrBwIW9tnpXOIH+QTDSH/D9f0bmCLewDn1I4HmwtAypPDZ/oe9oXKf/aMPsWxSs/RR13FHrURiZE1gDR86tKHEdCDMKX+XCwEhrOVCvqBeHNaW6ui11/mWDtLQ1kEiWodXE4rwYgepAPssTPCMOjIdAk94TZ8pMZjch8HjDorGFUTUAwlkh64be0A9/ZCatiDZWtOyE7ClQmIdJICJFYhA+TRV4Fo5/QIHiUvrTEbkVRCxiJfsSBbfYk87OTExXxdazY5yUgiRKfpHQ1YSkONmAZY+gV4NIeVFfCXoLNA5h/Plb5LzWAyzF+IVXdNnvO/6GcsyhjC1vmWZ7s2pO3fdOqzriy9asnJxZREoerDLppDAhiIAEtCfO3F5rW0a6z1PX4/nf53nG5RqqrpieSnULEVh8cx4E7ugH78H8tG9eP/24oVezY+pkpA8b/abhPF8le75BqdsXUtaFeaTlTI2IByEoU1l8oq1mkokcZHElIRoWmpejMMCMyCvQXyy7JjjuUcgOl4tLCzCMpTHgFpcgkViX/dH/ax2Szf8m2Yqc/MN+1r7BM/C/rfCtRDWEozSkbMjq7NTY5t13dqE6dhG3wsSqlp+C9DDi0ifLrqmT1f6BgUaPjiHN0lJAGAfvpWcI4XjiHIMF6ocO/EjmMa9HeelQ1LT1PRpoce/sJwOTCQtc+kfGQp6Uxl+9JWtmL+jNEaJ0gKBgbsygR58B4sHfwV5aliVWg3vCHv6ymHcdG868IzrVsK6pnd71+/dsmXxbD3m3/W2ybn0T1/bQFe5I8euX+9ybuqbXMPbDA7ZCKV4uMOecyz+9OfmWvj9x9zEw6JW+JuOX298WhE6qtwLEV3TL1tb/AWj7sqwfqaro/sdmcyM+vBp2XzzDEzaBiQsNH+e+eeTjQ+ohwqnG0BYhfVzNYKrkOmpyauYYH8KvD8G6RPBszrC6Jq+ystl0ghzXEZjR5+O4+iZwTh+eG7Yqa5rq/3hGzzTSkXKn4YgIITVABjBP+ZzP7i8ydasrZCetuCHvIvFRs92SEdlpnCYE2LOQi12OA7RNf1yjrphHIyE9yOXPnfNMDg70DpdTf8DWDKs5rRvMVwChAWrUgh21HzllD0NrigqlxKVC7bKQuOOWeGiuI7OTkhb6T8C/Xw3xkel9cXxj6eIxiY3Hhx3X9dHsWJwDaa3l1+zd9Mt/F4tUk/ijWnP+/DBb8++LWqvnh0c7NDGta0pO7kl6zpb8AJzEUr91kYEFdeBRCt69Nm4+AsSl6jwjVGckY6VwPwUpLhLURx9xliWvxFHi/w+zB0SWCnLsVpxnoXesSI2ngp4zmRJXPgf/0IleGH51R6uwjeX5MR76qtITh7+8N9Cp4GF7Sm8Zl1s35pVXVomm/5c1vG+Wm284njHJeJq44/FjixUAld8w7uijW6+xo3MhW2S6+oIVHumqpewglJ87+LFtcFUcqur+1vxwPcZJqYPMOyhXw6GKI4+4/GwQpjCBhe+6XDIpFb06PM+np5hhS5eXzw9bLJ2pBLGv4Fe36BU4kA6IQGw8MUY6MJywVeqDs54Z69zrWdY7jI3G1ZtUiSV6zzDI3IqLLew/wu9jspl+yywrA1pEed5QceXPT3jBb/DLrA5ua5UHZ/4eMTbFx+fwvE3DJO8fANrjlctL7giJhRx9MrfR89R+VgJ1Y6currONuwd0FNsxwtV02mPlWGLy1TxlPHf6Hh8PH9xesvw9yRM+5PIRT2ZIgVKKZxWUY/PT8aTFPji0i3m4Ed1hDWV/7uY9bNGtiGqAyorJRWSqCgdkrQiR5KddrwPlsq8xfhG6efvx8dvtiQczDdmmPaldDBxSVYeZ3GJXxUMWzxq5d4fPz7Ym7X1HTAL2A7NqtJHEQ3qtCPjw3LoxB/v+OMZ5VVzR5aHWRuErYA+y4uu6fM+Xl9J/lh7bFvbY+vmv0bWos9tsXAWSLIiaSnyApHxJz6SbFSFuXTw8i86r5vVRW1m+6IHmUREAuI0lcREP5q2ztWPrO9/YK54xsXHI56+cePvj3qBfimZNS+J5FWMcrjptThsRd4dPX9+DcwEd5iQphwozfkCwJKaLv9ewHYKeicfSudwShcnJDBBOD3MTwGRO0cqLIj73jQTaejDBYaPHTBgJ/i5+HyYijd95sFhRzkzB7yL2IrCtGwezj9nOQVTUlfPwiicifnu5J0qHHd8mXHIG6ZD7JQqIk9kJK6QwAokMWRUhMaSeJ0vcfaiXNhs7PyuwpYV51Vh+EM/Pu2M9GckpyiOuZm2Wvtom+Y4me8xPbvIIujzPu6Wbvyt1ejL3U7Sv/v754ZHsORwaX3KGdwiJhO5pzY+Mivk/urVq52jTnIXlEc78LKu8qAMx/G8kHhyOicosz0ovM3IrIDKb15HSvDoOoqv+hMLYCOWI8ash0vmufryZVcqLz4u8fym3ov1xT/EVp4UDUTn4/iS0xW+sZTMojASmLqGp64iH4FRXJQ2TKj+lv7JVRTVxwQkm9APyaboGnGMzSVR6VR87ipsVT645ovOzi5tamb6zzB1/nqzjz+s9YetwLioZW5C8jq08K9+1IxS8yQsfF6ap1WL2BK8VOaJc6NbPcPrx7wJ++hmHQUPvOaQgMJ3ETtVlERDP0wVsQ19uPgcLQyt/Dc+p4jlL6k/1xa2qVyh5ApEzEoErm/DsPOTXV3de6anq36roFyRdYWVbVSshHJEMt98saIXfIu9koplYZL6m/hUz7kS/Jt0/PE8+Jj6X/Y6k+fv2tA1BKIvB/OC8WnGAmp5dpqx3XW36fjgYK/upXbhFd+BrRlqn16MfkrspkoC4hnirYjbUVWzs4rHx8uL3cerjwt0TA4RcBcsuX8Rn97q54okVsCKJJ9YkSvy1gJR4aOtnAr6OJP+L13d+BKBKMEzHhAfgDh6yzD+vqHjTDDvYpAxLqwEfVdbE9bpIEi6V27tdLP+LnzPrWS/XrRTnz5d4e79+LNY7r4kP+Z7Jv7z1LyPL0B4Tb+ci9cXLy+eJ54e8Rw//rqqcUR+HOrgYVprJbBl5E2w63oI64J7k8mUDZLGhmAXs19ucVkxP8gKQu4ptCxbMy2TW3KAGI4u1P207ztH3CDx/7bL+Cdse8h1Zy5ev7Dp8uHD7blJuy0J69TV8XW6l92Dl3cbLG6g98idbhDgdANcY1ZY9o2N4mpNr96GRf1Da3Wui0RW69F1bWslvp81LD2xDTOGu9DhQzBc7AcYfYlkAqo6A6ozqHNBYJTESGitTGShsp0qQSxT4AcoPJQw0LBlEPhBFakHDjoLvY+XgVIyg7WK77tG8n9pvpHXBbXL+OMBd7FN6KLu+uf27esbX9RHdIkLbxvCGhgYsDb3v2a7obt7YHakpKmYiqgE2ioqJbzIOszXcSov/DAzRRNehyJKvPx4+igv/ZLKEaCkoZxUFMYXE1I8f7Xyq/UHp9CkAlfbCF3NdlhS7IQguA0N2wiJYy1ktC5IISb1Okr5jSYruy2SGlYkIkKLSC3yy/WrUWGzSnjaTUX/QEhYQuNewLCdwBFKRkpOuAfr4sBnwwfDg6B0MHagORhBHNqHw5WxTwYav6lAt/42MBLfrYZXHO9w3Ftr/B0Hp0pY+tkD29ddAz5ln8NGjddSlNPyhHV8aKjbzAS7Dd3egRcvgRHJWyrHASw9Pyp+vlSxEluH0jWAGQF9VVZMpxHVRZ/xSKQU4PR5Xy0+/sLQZCFS9DN/XKtSeh5WrL2x+sMyZv+W67+vwz5eC7oDx12rm9pakNg639B68XL3Qh+2Bm94DySxHhg0daBHSQhiCbyyyMS9SDi8RhEHyYP1qD9qak0S4VGn5VYrSTRKEkKHWYYiHuQmCYb/YKYLqS+3H5LYckxJmz6qhSYJ5yNgzgtuclESpncBfN8Fj3lgJdCSGpHcGECoxrouMoHjzO+4evLLMB1VKxJV8Wyj8Q80Ix043jnTu32hlTdkh08Yn7UWcnio9Qs3pzZm0lN7LCOxIdIZxbuQ1+lAVFFxJB7aMeUIiPkiPRPjo2v6dPF4FVjHnxi/oQK0Az/bymf5uI7ayGLj6eM63nrbF5VNXzV7nv3HViQL3JAEaSV1z0iBNJIgJBCYkSKJYbdjEiSHw7a0BI5s6QBBbINUswMUsQ6E11UojZGccA9dcZDBdQY+TgyFTgkiEKYyIBvstAQzIRk8cBJ+A2j4gZFDFWAqjAp3V5IhQYYwwUJ57ByS0QINzMYK8FyrRxt3KNbXb2qG/UVNT5wDyCt6/A0boGbdqzPA4tD21SPquWihPy1FWHjQzYs3xnZkM95ePIZd8RccBx1xez/UPowp46I4+uVcLD9/8Plq0Gfy6Jp+uez5uqPyY+UtNN5DuVQc06drpv4bIDXsjtsMpdkOSC79QK4Xog3PzwF4IBNCBiIhpBSpoE8jioqWaM2KCRuOqwLXgIQItKIe0lCYD/lZjoqgGIo0+J++SsmMKA8eqQ21qHuUh2PfzQHN6vgG6vVK8GfmQhcbr3Yff+AEi3rtdCtNF8u/eIWD2ATXx4Mg0XH1Vr/hm7sDQw8PvyvTrriKWocEE0C6oM/kJRJHrAykgj6WGlq+JUifu6YfS6pu4/UVa6AgQcXKi78ApekhcWFBwMstEkTX9MvVHw+Lt2ex+4+Pg62CxgsHEwZbAdgWIJfA+ICkfDRYtyAwWWB7Ay8F8VT/KB0bOJ4Gx/CQfUKSwZGrJJs8iZHYgB0zMB+zk8hopQ8hEcEog2ERASIBAOL5fIrVIKLxXKtzKPZLgZUckvGf+/nH5HsK0+Uz3316zeAjj3D23Lwu90w0ZwNpiZ72UnvwfO/AXIFnXfLBxLOsHn6yiLqmr3oQ04LHX9hq6TFHI6txrlYWkHj98UT1lh8vryR/rIKq6aO204drdP8hRWF3itmLUw42QnW1CSTSA2IAIXkWOBYKLWw8wjVqNkEaFqjFwLQNJhWI4ZiFoiq6QX0SbsEo6HMoWVFCYprwjw6FP65BXCSoXJwiOwpnFK9A6yiWkQhRDwA9XAfpwLS/AqnqSKP7jwapquiznXFXMn6x8Yg/X/HySvLHKqiaPlZfvf0H6BloAM/v3tpzHkJwUx59Uxb4GE5Lfnt2ZGS16SX3+F5mq4llfegtwnaSR6J5EC8hPUV6IDaS6aDnoZ5DpYe6AtdgOr4pyhXLNPH0KKCo/DDP7N+S+mI6qHzbQr7AbdgW+iylWn0l5cf6E29ftfSN6L9lGl04x30tOtMHklmLhxpClW9BL4S1T+i2uNPRp+0FflD0AN9A9LHnmHGBBfJCE3QL9ALiguoJqiu+64gDzWGIIAlhzhaSDsMV/yjJi3BxyY9khP9BXBSzEMY/AFORGMmM1yyKZfmm+ZKuJf4uMHV1THEj+o+S864E7zYd/8Dliqp2MamvPbt9uw4dY/M4DnXTuMuXx/scK9iHLcbryzfKwvOJBSGNPl10Tb8WV0xYyMFymDdXXv46Kq+ueChJQI4WlSUqf8StOf5CNdXqr9afxe8/Gm6AoLAqGKyCGLSG350ACFzKM2FvaeOseEhFOsjItdQ2S6wYYmkOdl2+CfLBvmpIV55vYY2Qn6uAxAWC40zbhxSmWArcQj0TSIiSU37mx0kgVesgLereOSz8E5EWJa6Qzyh1hZEcO7xY4Ct9WLfNvwa+5xA2h6uGP6vMPxMsZ8WNf0Gf+cOCw9usq51a5+kNG9Sn1IjJsjoO0LI7EpVra/vxhPdFs7JyjYriohlbTAKGxO1C6oJEljseOLqmTxfPX66OucJK66OUNzuDjK7p05UIbGwX25I/vrj4BYrnD0uZ/Rtvfzz9fPsPIkgkbL0DZNMFRVEHFEY2ZCBTcwMLdfCsCCVN4SwpE9YG+ARNgD24IDHYSYB1yNCYDkLRFoC8oOUG40AKQx5IYyAmlQ6SF7dDoSof0hbJiApzqLs43aPc5UG+AvVQ/4T7nGQFQiJ5kdbAkmgH2Sz0FaWB4gLrad22v4nmuvPt/yzCc1+V4t0e4z93r8PYwDCvNANxLSthkai0jmCf5+jq6y6Y4SkjTfoKprgWufj9Dg3AozBmiK7pl3H8WDH3u0YfLY6u6c/HVS2vSvsxoygyTF2q/qNenEyjJ5NJPYGPRidME1M1/JYqwyoNq32Ihu4J0z5M+WA2DoqwEI9wfmEaEhQJzPNsKNOh0jJwrfRVJqbnNOrC6IGwQFzgHiKrpCuq2kE+FizrMXWE7IWCEKemg7hSiimOQchNIC3EchqpHlBO95TshQThkwF5TL9k+Mm/MZLGzVo3AlQdLzagDle1vCYd/wU9/5Z5ZcyZPnNow/J8ZHZZCGtsbKw3rdn7nIzTx42o0WfP1cPKuYJ6XPFs5q7p8zmKx5v8cdcxDeMPOR1fj+gh4X10TV/dukiC+nJPeLy8eH1hrtm/UVvpKxcrP2oL/dlcs1eQ9PCeo73wGcp+R2Xyvlp74vH19B9EkoA2CYKUlcQqJCQj6vkoyBjh/IurcJiy4Zxy2FMptRBO7sK3kClR0UYUZAX+wMqfC1ICiYHMYBsKSQsSFKaAUEqZLoiK00ASFsgpN0UEUWE6yOkiiArE6NmUb91OWwAAEuNJREFUszCNxA0c/uBoF04W86YOarWQAYjGmHBBEIkUiXEqib025hNmInWknv6zKo77Sh3/RvcfSx5Xl4O4yr5Y7NxiuEEQFT4uvs8yrF5VvosX28LLS185vsiRHkc9YPiJtrCbJIzHyx3gJdfpl80flZWPR6qIxJghus7xjSqj4E9UNn2VvN76Csqq6XIR+48OYEeGlcAaXhLfQwxNQcgQEI9IErOOxBUuCuDLz9Arm5iyOTaYy7Jty8hAb2VCm43ZmwnwQTbgFpAWyA4SGEKhaMdgYNpngKAcpeMCAfFjYGE4yAqco3RZ0LorUqOkxVkf6AgzvFBPFbISSsOUD+WRrWijpcwbmI4Gomj4yxAIv4bPVU+q9sfxk/EP36UlfP49N3vNWr/m9CZdX/zzjDDofAoW3XHVr9NPHdB8p2+uORl/mjFLUktMbBTtkSJbpLCRxYyD5OpJps/4+DJuvq5IIgoLqfi3pLzcRuloM7QSzKImsBSWG80LVKkxkSvOkFHaCjL5QvrPN9rwvaSVtEg2ICmQCNRQkGjwnlOpNktMxdds+GxcRFrIyCmhTQMEUJjl4qwtzPbAOVC8o0DUZroGiMmBpEUfRBZ4DvRUJC4/1GOpij1ML9XU0PJdFxIZGsOpJkkOQ0YdFh5CPodKl0WfRqQkVUhTIEf1iN4GkdJU4Rx/xsJfHkpfMv4cd+IAUJb1+YdkfSU7NXp6+/bti7qquKiEdfVq0Gl2TO2DonYzAcUTCv0slCB8FuGia/q8j7iAPl30aNIPHVKq55w+00MvjFLo05WmV8H5P9XLzydVF/H0xbGl9UGfjm226B98po2u6fO+0f3H9M7SbT1h+FoS00ybSmm+5/RZHxzbwWvVHtSvNuLRR4BKl0vPtHRhWh1SESUsNBkH0qjvNiAx4MA1JDBc4yBmTPmwJArJCFM+dA1SE5XsmFIqRTzKUrZYkMio78IUkauFoW6Mcbin1GWrOR8nqOEUEUQFmuK3ZdEw6NFg92s9j3XLp0CIsAuS8VdPkcKhCZ9/KAc81x/c3NdzFjy6KHZc0YPNh7VhDg9jYnh4co9n2dvx1nLalys7Rimx2xLGigfEJBQ0Xr149FkBVb04BQiTlPAFbTiDxRGKM1pJf5AgarPKG0sQu413N07hkCANO5m0fSebtCwziW5DqMISHTRMJCDF23inYbmsauNCHq+Vn1ta5dErzKN8psP/RiIXVpAegKJQ30Y06AQSEXdAIpdL0wbTNsLpoSIeCwRJHZYBpTusIFAIlPC0iqL5AxoCcmLPQkkLdITRCc0dSFqQD1A51g4pLOXmhZCwDMO2BpH9q6ZtDoU4oKQIy5yEynFnv+mzw+0+/q3Sf5yT4aYs89zq1alLIK7wYeQANcCpgW5AOaqIARzxcudrXrMTz+cuFAxBI1Rw06eLKz3xsnDikt+Mmr9mWBlXrbySeJAlTt8MXJImXHRNv0zx2GpWZ3r0KKqzXHlRHH26+fQf+mkbg56ADjppUuihMJl7BEhGtmnj+4Phj1lEUAzjaQcgJkzcqPPmlI/yjdJV8Trf/+hbeYyP0uMS0zSVF8SEaSELxkhR6a7IC1IVHkNMBWEkCljxYQ7YXgWKrDCHw2ohJDDKSkr5Tst3TANBp7DdgkTFKSOpxYMtV2i3hXQoJjwbBo3L4oibAajdXmSbCl01PEvi6x3PetMvwfi3cv+xHpPRk8GZvo6Oq5y5FvZlvtfqQZ5v5igfH7iRdHqrn/H24McyEb6ejCUxkCwqEATi8JDNKtWRIxI6wrLj+aOyQgIqLT/KTZ+OLYnCFGHE60PdSgzIgVmcfrbt5evjYkB97VeNyv8plx/UYoChElhYgB7KtD3PAUWRpejIVNzNAjNzyDuYRqnrMF5dIx4CkTrlAJQRps2FhZIX5lqYwfFLOygTBeSmkUhDEgNvIC7MR5ML6JhozoCpn+858G1utbH4j7BRT0Z9VlZzbTyOKJCKeCjkqYbkFBJh+DXCPVcKuXKIFURlm8WBoZSFOBCYmk6i33ioT+Kw1CegEMspcFfe+M8+rRySNum/YUwm9I7TPT04NWOBDg/nwtz16xMbEp3mPswIOuI6G7wBSlynz1pQWZEIP0smIcEEWN3QsfJDn+nj9FFSPh73wilgdE2f+eOumo4pPqWI2kI/LKu4RVXLq7H/kJopRUFhnkj4joNT9KC/BlZgAIVD1I+cwASVUBgCIsF1KEQxJLpGPKHGP5LYrAs5ikREnmJ61KF4K5cG1+REVS6HC1JauGroYYcOrLWUEp6MSF0UpoZgK5hV2dgEzeNLYbMBnRQZEUPnOwGMT6GOp57Kg/0WTCMYjnsQHpDmlJFTR5IcNt/alvV1PdF5NsKcLSpGG03L6QcjnWDpeIXqgFYb//A9wGi1+fMPDeqY7nae6uvT530KKp+JebkhHJyX6Fqz33X83tCgRr1d6gXBH+XnFtEwDmEVMBfAtbK7UvHxVTb1gGLQokbFVBZMDtUJHmT+dsPxmqSRU2nkrxkWxhfbOfEVwLov4sIaonSRr1qZy6vy8xliPbn+qPjYHxSm6mJwdB357DfaVtJ/BMLeW0/ayVQSR6TA5AB7h8kwmFeRrFBUSFYkJk7GsM+F5SuiCQmFBEriCskHYcxfEM9ozBjBS/yaKD//rBzndjD3BHswAcmqwFdhOWGugCw5owwpEt9sxMlVGWQEK4GlcAOi1XAcL6eLICfdcMFmNDnH7xdO/YTCHTkxM2B6EiSPbuXmHrZO5eJy4Iu6lfo2Gu8orFfA+PM9UMjnHpBIx9v+/Q9Wm8nMfcMTE1d7u7vP4Ec6fzy1wqOGP3xI63JHjgT2/rsy/boTbMP0pe78dVUWS5wjK0VUjIqNN3kA62ZYeIcfxofXDFNFUZBTT4W6m71mWBlXrb4yWSoEYWh0jVIUdJEmzA6o18mRDN7dCplCEkK8IiP4WRAU9OO8j5wimZB3SAhKYlJEphLkJCaSEP7PEdxsfVG5UWFxP6qPPngTlvBED6IWLN8dTPmg8ocFPPRXWBdlFWqqCEmLlhAgLRtKdLaAkpQNfRUM6DUQGOUiTimNEaT7FvRVw/F6K91XG4/mHf9KPaovvJ36jzfSS1mpc6mUdhnvhZL4a0GjZsKBKK+n0+kt0AHvztCAsIzjeeAeUKVPF1l101cBWCICxcGmcPalUeHRnyguIsJYej79fFnpKxdjrKhu+spVK69Ke+OW6SXlh7Xk/8b7D5umJKY6nUiQAEmp5ZKoD5Ay8kTFzcAsJIrL+ZREYCWAaU4ubXRNP8wfpuSuGubHMwCJhSuGPCiYJIMw5GV6xkfY0Wd+WoPiBAlEhvnzNluw3SKZYTkQHIQ5J1RQDg7Lw/QQGUIdFp4wcC9KgQ/7KkxjucEHROVmc3ZaCFfEjMxUvlPvBZ0WhT1Q1zG06hQKyGPA9qEh4bPRJuO/0p//WvoPyXpa77BPr9L1mn64QiJRT0vlP3jg1oyn0/th1dnN6VOkQyh8wVRuPpLUH9GHi+sckD4vLaj43NSHLwfv8cKjbGxdgc97JUpFpIRbpovKYHTUltkpHYkyEqNYf1gWfZU+Vn+JiMZERS4qKyTAMv1hmwoItLT/aL6OL9cn8A4mknhDkR5CUuh43ExhAXjnIQVxRQ9UwnU1JM73meHISINzlY/1Ir3jwNQBtui5IpU3K2mFZbEUEhgJiHlZhkqI8rws7hPFxBHlZ5romu1CGRSv2HyQEQiLPkwefJcSk2o0mU+F8Z46KswbKd8qvRUWiq7BsuoYlF/q+Jd839p4/KNnFHhw+Fbc819r/y3dHO7qsk9D2lLPBvEq59SLXC6CYSCq1OTk5F48g+FxLyQSvvyzhFK8taaYL1ACiYdkkSOg/HVO4irmAySLlR8+yHy5wnaWysTF7YmnRxdyecMXFDcxx3KjNCUEGUtb2r4Iixwh5qebxEG58v2Hkh0ERqlLp5kClNLkngLSyF8XExrZi089SYbFm9DRg1FCbEKyoxQE8sqFkTOgTwrDVIPCP/k8qpRcGrxMEXmxnpwjUeXbhjpgA2bBNsp0HPQWOiwNOnddw5YcNIdSFyzTlUKehEbrLDxDNn7osjCXPw5FO22qgPfKHn/pf8XxxxetvSvYlX8BxBVKCdGDmPPDhz0W+Oijjxof//jHt+Hh2oko/qKqFx4l0BJQmQIwS3RNn/fxZXqGFbq4nQzimI9tKFs+S1S1KJ9XoQkEfUQwtKg98fSzefMMwmx5F28/IqK2RLjM2b54/gX0H0v6+IiDZSVgHJogfYWNzDMUpCtsUkKg4pKIUJAsnNTlkjNWzfBCPMOhi8JAiCSqPBmyMFVQ1OdctQwLywNZ5cPCpDl80D6IhjzBASQF0sUeREpSJCyE4ceSpJXbEO2612AHepaTSRn/YrtEAD3n8xV/ntv4+S96nyGRO9gccQZmEPiBK3bRi5kPHcG+v2T32n2+53bxNY8oQyWIB0SR9OmqxMeTh5lm/8azx8srEbCQNSqTpUTX+eagwCiPqiWeQAXO/olHV2tPaYUFjWCxsQJjt7MV564K6iOB2Xj1adNGa3PqDMFl4XwSSnAQCUIibqFPlwtTwbiOkoSR+JvLx3KYv9BXaSrlLyifSegQBNMFTAWhiIeFArRZnoX+8Y2EzKhbnuNlYO9wFpZXkwoH5Kmj/6qOFTz+0n8+Y4Y/2pVIcJqY35+YJ6wjEN33ZzL9kPY3hWjx6Sv+RcByLIQAZZYQJSn2C944FRF/QkvjQ31XZDcV04GVPOGl+WdJEhVGbaNPV3d7Va7ZP83U/1ACgzTjkg4gjUFvHhGWkrPAPnnBLNeFSEKKfAbzOu9yBAUdVj6cZURpZuU3XOUILioD93x2IEnxxFGc9c6M+M93cHSNZVzHquBQDeMn4x898wQ2us7pgGvAbyU8/z5e5EupVEqtJirCgp4KHxVI7sbrQIYKHyKF3+yvIvEEX8FsQNk9qXwgBpgQwNo7p9OKrukzfdzF08+WTmYrV35YF+tU8bEpYImInGtLVH+8PkzZ8iQcVpjrawXCLOHH5uo/9JmWjbXHJMQcNhVW8bOklbsumnJw7Q+cgtVK2mJxAUNNKKncp54KHuzAwnjCE01B1UIHA1A80ik/IkdIfTj6mE8MXh2sSKZhdHUd+IcDykwFLj4eMv7Fv+il75c8/xEmeHaojD+jZ4LgbsPVVvO5iutg4oSAFCCiAqVp/jrUKRU8mzVexsube05ff3tiD0Q1wkP/ojrYgeiaftiheHsjLKL4GrudTxYvb0H9h94bpzeAwCD4cAqJf5SmlBjFH5D8ChVC1Q8KyIkrjtgbE64y4lqtINJHel5Hq4q4ZdsYzsWBWaU+rkFWtFzQbiNNnWciNbT/qD4+Hitq/FdE/3mWzmvQU+W4hZZPenQuRHRNfylcvfVjpUqz0Tj6dNE1/fm4euufTx1z5am3/hr6z6lj9A9ElneKwPJ3IYEVEpqKys0YFeUhoDBP4TV/+bjVIkfqKuu8/ixC/+tqR73111V4DYnrrb+G8a+h1tkk9dY/m7MxV7XUzwdP3ApBgCYG6Co+L6/+kcB4X0g0ERFFzwXjojBc5q8ZhqOKtWEoROmLEwSWBIHowVySyqSS5kIABEYhisRFEov8SgRWGD6K9OMgq8IwBIkTBBYXASGsxcW3pUoHgfF5iIiLPv9x+03kuLxMqaqsUj1KJL4gsFgICGEtFrJtUG6OwDhtJHHhqLOl+dBAG0AnXRAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBAFBQBAQBAQBQUAQEAQEAUFAEBAEBIGVhMD/D0fV/fpMMM+gAAAAAElFTkSuQmCC"
    }
  };
  const NoticeBar = {
    // noticeBar
    noticeBar: {
      text: [],
      direction: "row",
      step: false,
      icon: "volume",
      mode: "",
      color: "#f9ae3d",
      bgColor: "#fdf6ec",
      speed: 80,
      fontSize: 14,
      duration: 2e3,
      disableTouch: true,
      url: "",
      linkType: "navigateTo"
    }
  };
  const Notify = {
    // notify组件
    notify: {
      top: 0,
      type: "primary",
      color: "#ffffff",
      bgColor: "",
      message: "",
      duration: 3e3,
      fontSize: 15,
      safeAreaInsetTop: false
    }
  };
  const NumberBox = {
    // 步进器组件
    numberBox: {
      name: "",
      value: 0,
      min: 1,
      max: Number.MAX_SAFE_INTEGER,
      step: 1,
      integer: false,
      disabled: false,
      disabledInput: false,
      asyncChange: false,
      inputWidth: 35,
      showMinus: true,
      showPlus: true,
      decimalLength: null,
      longPress: true,
      color: "#323233",
      buttonSize: 30,
      bgColor: "#EBECEE",
      cursorSpacing: 100,
      disableMinus: false,
      disablePlus: false,
      iconStyle: ""
    }
  };
  const NumberKeyboard = {
    // 数字键盘
    numberKeyboard: {
      mode: "number",
      dotDisabled: false,
      random: false
    }
  };
  const Overlay = {
    // overlay组件
    overlay: {
      show: false,
      zIndex: 10070,
      duration: 300,
      opacity: 0.5
    }
  };
  const Parse = {
    // parse
    parse: {
      copyLink: true,
      errorImg: "",
      lazyLoad: false,
      loadingImg: "",
      pauseVideo: true,
      previewImg: true,
      setTitle: true,
      showImgMenu: true
    }
  };
  const Picker = {
    // picker
    picker: {
      show: false,
      popupMode: "bottom",
      showToolbar: true,
      title: "",
      columns: [],
      loading: false,
      itemHeight: 44,
      cancelText: "取消",
      confirmText: "确定",
      cancelColor: "#909193",
      confirmColor: "#3c9cff",
      visibleItemCount: 5,
      keyName: "text",
      closeOnClickOverlay: false,
      defaultIndex: [],
      immediateChange: true
    }
  };
  const Popup = {
    // popup组件
    popup: {
      show: false,
      overlay: true,
      mode: "bottom",
      duration: 300,
      closeable: false,
      overlayStyle: {},
      closeOnClickOverlay: true,
      zIndex: 10075,
      safeAreaInsetBottom: true,
      safeAreaInsetTop: false,
      closeIconPos: "top-right",
      round: 0,
      zoom: true,
      bgColor: "",
      overlayOpacity: 0.5
    }
  };
  const Radio = {
    // radio组件
    radio: {
      name: "",
      shape: "",
      disabled: "",
      labelDisabled: "",
      activeColor: "",
      inactiveColor: "",
      iconSize: "",
      labelSize: "",
      label: "",
      labelColor: "",
      size: "",
      iconColor: "",
      placement: ""
    }
  };
  const RadioGroup = {
    // radio-group组件
    radioGroup: {
      value: "",
      disabled: false,
      shape: "circle",
      activeColor: "#2979ff",
      inactiveColor: "#c8c9cc",
      name: "",
      size: 18,
      placement: "row",
      label: "",
      labelColor: "#303133",
      labelSize: 14,
      labelDisabled: false,
      iconColor: "#ffffff",
      iconSize: 12,
      borderBottom: false,
      iconPlacement: "left",
      gap: "10px"
    }
  };
  const Rate = {
    // rate组件
    rate: {
      value: 1,
      count: 5,
      disabled: false,
      size: 18,
      inactiveColor: "#b2b2b2",
      activeColor: "#FA3534",
      gutter: 4,
      minCount: 1,
      allowHalf: false,
      activeIcon: "star-fill",
      inactiveIcon: "star",
      touchable: true
    }
  };
  const ReadMore = {
    // readMore
    readMore: {
      showHeight: 400,
      toggle: false,
      closeText: "展开阅读全文",
      openText: "收起",
      color: "#2979ff",
      fontSize: 14,
      textIndent: "2em",
      name: ""
    }
  };
  const Row = {
    // row
    row: {
      gutter: 0,
      justify: "start",
      align: "center"
    }
  };
  const RowNotice = {
    // rowNotice
    rowNotice: {
      text: "",
      icon: "volume",
      mode: "",
      color: "#f9ae3d",
      bgColor: "#fdf6ec",
      fontSize: 14,
      speed: 80
    }
  };
  const ScrollList = {
    // scrollList
    scrollList: {
      indicatorWidth: 50,
      indicatorBarWidth: 20,
      indicator: true,
      indicatorColor: "#f2f2f2",
      indicatorActiveColor: "#3c9cff",
      indicatorStyle: ""
    }
  };
  const Search = {
    // search
    search: {
      shape: "round",
      bgColor: "#f2f2f2",
      placeholder: "请输入关键字",
      clearabled: true,
      focus: false,
      showAction: true,
      actionStyle: {},
      actionText: "搜索",
      inputAlign: "left",
      inputStyle: {},
      disabled: false,
      borderColor: "transparent",
      searchIconColor: "#909399",
      searchIconSize: 22,
      color: "#606266",
      placeholderColor: "#909399",
      searchIcon: "search",
      margin: "0",
      animation: false,
      value: "",
      maxlength: "-1",
      height: 32,
      label: null
    }
  };
  const Section = {
    // u-section组件
    section: {
      title: "",
      subTitle: "更多",
      right: true,
      fontSize: 15,
      bold: true,
      color: "#303133",
      subColor: "#909399",
      showLine: true,
      lineColor: "",
      arrow: true
    }
  };
  const Skeleton = {
    // skeleton
    skeleton: {
      loading: true,
      animate: true,
      rows: 0,
      rowsWidth: "100%",
      rowsHeight: 18,
      title: true,
      titleWidth: "50%",
      titleHeight: 18,
      avatar: false,
      avatarSize: 32,
      avatarShape: "circle"
    }
  };
  const Slider = {
    // slider组件
    slider: {
      value: 0,
      blockSize: 18,
      min: 0,
      max: 100,
      step: 1,
      activeColor: "#2979ff",
      inactiveColor: "#c0c4cc",
      blockColor: "#ffffff",
      showValue: false,
      disabled: false,
      blockStyle: {},
      useNative: false,
      height: "2px"
    }
  };
  const StatusBar = {
    // statusBar
    statusBar: {
      bgColor: "transparent"
    }
  };
  const Steps = {
    // steps组件
    steps: {
      direction: "row",
      current: 0,
      activeColor: "#3c9cff",
      inactiveColor: "#969799",
      activeIcon: "",
      inactiveIcon: "",
      dot: false
    }
  };
  const StepsItem = {
    // steps-item组件
    stepsItem: {
      title: "",
      desc: "",
      iconSize: 17,
      error: false
    }
  };
  const Sticky = {
    // sticky组件
    sticky: {
      offsetTop: 0,
      customNavHeight: 0,
      disabled: false,
      bgColor: "transparent",
      zIndex: "",
      index: ""
    }
  };
  const Subsection = {
    // subsection组件
    subsection: {
      list: [],
      current: 0,
      activeColor: "#3c9cff",
      inactiveColor: "#303133",
      mode: "button",
      fontSize: 12,
      bold: true,
      bgColor: "#eeeeef",
      keyName: "name"
    }
  };
  const SwipeAction = {
    // swipe-action组件
    swipeAction: {
      autoClose: true
    }
  };
  const SwipeActionItem = {
    // swipeActionItem 组件
    swipeActionItem: {
      show: false,
      closeOnClick: true,
      name: "",
      disabled: false,
      threshold: 20,
      autoClose: true,
      options: [],
      duration: 300
    }
  };
  const Swiper = {
    // swiper 组件
    swiper: {
      list: [],
      indicator: false,
      indicatorActiveColor: "#FFFFFF",
      indicatorInactiveColor: "rgba(255, 255, 255, 0.35)",
      indicatorStyle: "",
      indicatorMode: "line",
      autoplay: true,
      current: 0,
      currentItemId: "",
      interval: 3e3,
      duration: 300,
      circular: false,
      previousMargin: 0,
      nextMargin: 0,
      acceleration: false,
      displayMultipleItems: 1,
      easingFunction: "default",
      keyName: "url",
      imgMode: "aspectFill",
      height: 130,
      bgColor: "#f3f4f6",
      radius: 4,
      loading: false,
      showTitle: false
    }
  };
  const SwipterIndicator = {
    // swiperIndicator 组件
    swiperIndicator: {
      length: 0,
      current: 0,
      indicatorActiveColor: "",
      indicatorInactiveColor: "",
      indicatorMode: "line"
    }
  };
  const Switch = {
    // switch
    switch: {
      loading: false,
      disabled: false,
      size: 25,
      activeColor: "#2979ff",
      inactiveColor: "#ffffff",
      value: false,
      activeValue: true,
      inactiveValue: false,
      asyncChange: false,
      space: 0
    }
  };
  const Tabbar$1 = {
    // tabbar
    tabbar: {
      value: null,
      safeAreaInsetBottom: true,
      border: true,
      zIndex: 1,
      activeColor: "#1989fa",
      inactiveColor: "#7d7e80",
      fixed: true,
      placeholder: true
    }
  };
  const TabbarItem = {
    //
    tabbarItem: {
      name: null,
      icon: "",
      badge: null,
      dot: false,
      text: "",
      badgeStyle: "top: 6px;right:2px;"
    }
  };
  const Tabs = {
    //
    tabs: {
      duration: 300,
      list: [],
      lineColor: "#3c9cff",
      activeStyle: {
        color: "#303133"
      },
      inactiveStyle: {
        color: "#606266"
      },
      lineWidth: 20,
      lineHeight: 3,
      lineBgSize: "cover",
      itemStyle: {
        height: "44px"
      },
      scrollable: true,
      current: 0,
      keyName: "name"
    }
  };
  const Tag = {
    // tag 组件
    tag: {
      type: "primary",
      disabled: false,
      size: "medium",
      shape: "square",
      text: "",
      bgColor: "",
      color: "",
      borderColor: "",
      closeColor: "#C6C7CB",
      name: "",
      plainFill: false,
      plain: false,
      closable: false,
      show: true,
      icon: "",
      iconColor: ""
    }
  };
  const Text = {
    // text 组件
    text: {
      type: "",
      show: true,
      text: "",
      prefixIcon: "",
      suffixIcon: "",
      mode: "",
      href: "",
      format: "",
      call: false,
      openType: "",
      bold: false,
      block: false,
      lines: "",
      color: "#303133",
      size: 15,
      iconStyle: {
        fontSize: "15px"
      },
      decoration: "none",
      margin: 0,
      lineHeight: "",
      align: "left",
      wordWrap: "normal"
    }
  };
  const Textarea = {
    // textarea 组件
    textarea: {
      value: "",
      placeholder: "",
      placeholderClass: "textarea-placeholder",
      placeholderStyle: "color: #c0c4cc",
      height: 70,
      confirmType: "done",
      disabled: false,
      count: false,
      focus: false,
      autoHeight: false,
      fixed: false,
      cursorSpacing: 0,
      cursor: "",
      showConfirmBar: true,
      selectionStart: -1,
      selectionEnd: -1,
      adjustPosition: true,
      disableDefaultPadding: false,
      holdKeyboard: false,
      maxlength: 140,
      border: "surround",
      formatter: null
    }
  };
  const Toast = {
    // toast组件
    toast: {
      zIndex: 10090,
      loading: false,
      text: "",
      icon: "",
      type: "",
      loadingMode: "",
      show: "",
      overlay: false,
      position: "center",
      params: {},
      duration: 2e3,
      isTab: false,
      url: "",
      callback: null,
      back: false
    }
  };
  const Toolbar = {
    // toolbar 组件
    toolbar: {
      show: true,
      cancelText: "取消",
      confirmText: "确认",
      cancelColor: "#909193",
      confirmColor: "#3c9cff",
      title: ""
    }
  };
  const Tooltip = {
    // tooltip 组件
    tooltip: {
      text: "",
      copyText: "",
      size: 14,
      color: "#606266",
      bgColor: "transparent",
      direction: "top",
      zIndex: 10071,
      showCopy: true,
      buttons: [],
      overlay: true,
      showToast: true
    }
  };
  const Transition = {
    // transition动画组件的props
    transition: {
      show: false,
      mode: "fade",
      duration: "300",
      timingFunction: "ease-out"
    }
  };
  const Upload$1 = {
    // upload组件
    upload: {
      accept: "image",
      extension: [],
      capture: ["album", "camera"],
      compressed: true,
      camera: "back",
      maxDuration: 60,
      uploadIcon: "camera-fill",
      uploadIconColor: "#D3D4D6",
      useBeforeRead: false,
      previewFullImage: true,
      maxCount: 52,
      disabled: false,
      imageMode: "aspectFill",
      name: "",
      sizeType: ["original", "compressed"],
      multiple: false,
      deletable: true,
      maxSize: Number.MAX_VALUE,
      fileList: [],
      uploadText: "",
      width: 80,
      height: 80,
      previewImage: true
    }
  };
  const props$C = {
    ...ActionSheet,
    ...Album,
    ...Alert,
    ...Avatar,
    ...AvatarGroup,
    ...Backtop,
    ...Badge,
    ...Button,
    ...Calendar,
    ...CarKeyboard,
    ...Cell,
    ...CellGroup,
    ...Checkbox,
    ...CheckboxGroup,
    ...CircleProgress,
    ...Code,
    ...CodeInput,
    ...Col,
    ...Collapse,
    ...CollapseItem,
    ...ColumnNotice,
    ...CountDown,
    ...CountTo,
    ...DatetimePicker,
    ...Divider,
    ...Empty$1,
    ...Form,
    ...GormItem,
    ...Gap,
    ...Grid,
    ...GridItem,
    ...Icon,
    ...Image,
    ...IndexAnchor,
    ...IndexList,
    ...Input,
    ...Keyboard,
    ...Line,
    ...LineProgress,
    ...Link,
    ...List,
    ...ListItem,
    ...LoadingIcon,
    ...LoadingPage,
    ...Loadmore,
    ...Modal,
    ...Navbar,
    ...NoNetwork,
    ...NoticeBar,
    ...Notify,
    ...NumberBox,
    ...NumberKeyboard,
    ...Overlay,
    ...Parse,
    ...Picker,
    ...Popup,
    ...Radio,
    ...RadioGroup,
    ...Rate,
    ...ReadMore,
    ...Row,
    ...RowNotice,
    ...ScrollList,
    ...Search,
    ...Section,
    ...Skeleton,
    ...Slider,
    ...StatusBar,
    ...Steps,
    ...StepsItem,
    ...Sticky,
    ...Subsection,
    ...SwipeAction,
    ...SwipeActionItem,
    ...Swiper,
    ...SwipterIndicator,
    ...Switch,
    ...Tabbar$1,
    ...TabbarItem,
    ...Tabs,
    ...Tag,
    ...Text,
    ...Textarea,
    ...Toast,
    ...Toolbar,
    ...Tooltip,
    ...Transition,
    ...Upload$1
  };
  const props$B = defineMixin({
    props: {
      // 图标类名
      name: {
        type: String,
        default: () => props$C.icon.name
      },
      // 图标颜色，可接受主题色
      color: {
        type: String,
        default: () => props$C.icon.color
      },
      // 字体大小，单位px
      size: {
        type: [String, Number],
        default: () => props$C.icon.size
      },
      // 是否显示粗体
      bold: {
        type: Boolean,
        default: () => props$C.icon.bold
      },
      // 点击图标的时候传递事件出去的index（用于区分点击了哪一个）
      index: {
        type: [String, Number],
        default: () => props$C.icon.index
      },
      // 触摸图标时的类名
      hoverClass: {
        type: String,
        default: () => props$C.icon.hoverClass
      },
      // 自定义扩展前缀，方便用户扩展自己的图标库
      customPrefix: {
        type: String,
        default: () => props$C.icon.customPrefix
      },
      // 图标右边或者下面的文字
      label: {
        type: [String, Number],
        default: () => props$C.icon.label
      },
      // label的位置，只能右边或者下边
      labelPos: {
        type: String,
        default: () => props$C.icon.labelPos
      },
      // label的大小
      labelSize: {
        type: [String, Number],
        default: () => props$C.icon.labelSize
      },
      // label的颜色
      labelColor: {
        type: String,
        default: () => props$C.icon.labelColor
      },
      // label与图标的距离
      space: {
        type: [String, Number],
        default: () => props$C.icon.space
      },
      // 图片的mode
      imgMode: {
        type: String,
        default: () => props$C.icon.imgMode
      },
      // 用于显示图片小图标时，图片的宽度
      width: {
        type: [String, Number],
        default: () => props$C.icon.width
      },
      // 用于显示图片小图标时，图片的高度
      height: {
        type: [String, Number],
        default: () => props$C.icon.height
      },
      // 用于解决某些情况下，让图标垂直居中的用途
      top: {
        type: [String, Number],
        default: () => props$C.icon.top
      },
      // 是否阻止事件传播
      stop: {
        type: Boolean,
        default: () => props$C.icon.stop
      }
    }
  });
  const mpMixin = defineMixin({});
  function email(value2) {
    return /^\w+((-\w+)|(\.\w+))*\@[A-Za-z0-9]+((\.|-)[A-Za-z0-9]+)*\.[A-Za-z0-9]+$/.test(value2);
  }
  function mobile(value2) {
    return /^1[23456789]\d{9}$/.test(value2);
  }
  function url(value2) {
    return /^((https|http|ftp|rtsp|mms):\/\/)(([0-9a-zA-Z_!~*'().&=+$%-]+: )?[0-9a-zA-Z_!~*'().&=+$%-]+@)?(([0-9]{1,3}.){3}[0-9]{1,3}|([0-9a-zA-Z_!~*'()-]+.)*([0-9a-zA-Z][0-9a-zA-Z-]{0,61})?[0-9a-zA-Z].[a-zA-Z]{2,6})(:[0-9]{1,4})?((\/?)|(\/[0-9a-zA-Z_!~*'().;?:@&=+$,%#-]+)+\/?)$/.test(value2);
  }
  function date(value2) {
    if (!value2)
      return false;
    if (typeof value2 === "number") {
      if (value2.toString().length !== 10 && value2.toString().length !== 13) {
        return false;
      }
      return !isNaN(new Date(value2).getTime());
    }
    if (typeof value2 === "string") {
      const numV = Number(value2);
      if (!isNaN(numV)) {
        if (numV.toString().length === 10 || numV.toString().length === 13) {
          return !isNaN(new Date(numV).getTime());
        }
      }
      if (value2.length < 10 || value2.length > 19) {
        return false;
      }
      const dateRegex = /^\d{4}[-\/]\d{2}[-\/]\d{2}( \d{1,2}:\d{2}(:\d{2})?)?$/;
      if (!dateRegex.test(value2)) {
        return false;
      }
      const dateValue = new Date(value2);
      return !isNaN(dateValue.getTime());
    }
    return false;
  }
  function dateISO(value2) {
    return /^\d{4}[\/\-](0?[1-9]|1[012])[\/\-](0?[1-9]|[12][0-9]|3[01])$/.test(value2);
  }
  function number(value2) {
    return /^[\+-]?(\d+\.?\d*|\.\d+|\d\.\d+e\+\d+)$/.test(value2);
  }
  function string$1(value2) {
    return typeof value2 === "string";
  }
  function digits(value2) {
    return /^\d+$/.test(value2);
  }
  function idCard(value2) {
    return /^[1-9]\d{5}[1-9]\d{3}((0\d)|(1[0-2]))(([0|1|2]\d)|3[0-1])\d{3}([0-9]|X)$/.test(
      value2
    );
  }
  function carNo(value2) {
    const xreg = /^[京津沪渝冀豫云辽黑湘皖鲁新苏浙赣鄂桂甘晋蒙陕吉闽贵粤青藏川宁琼使领A-Z]{1}[A-Z]{1}(([0-9]{5}[DF]$)|([DF][A-HJ-NP-Z0-9][0-9]{4}$))/;
    const creg = /^[京津沪渝冀豫云辽黑湘皖鲁新苏浙赣鄂桂甘晋蒙陕吉闽贵粤青藏川宁琼使领A-Z]{1}[A-Z]{1}[A-HJ-NP-Z0-9]{4}[A-HJ-NP-Z0-9挂学警港澳]{1}$/;
    if (value2.length === 7) {
      return creg.test(value2);
    }
    if (value2.length === 8) {
      return xreg.test(value2);
    }
    return false;
  }
  function amount(value2) {
    return /^[1-9]\d*(,\d{3})*(\.\d{1,2})?$|^0\.\d{1,2}$/.test(value2);
  }
  function chinese(value2) {
    const reg = /^[\u4e00-\u9fa5]+$/gi;
    return reg.test(value2);
  }
  function letter(value2) {
    return /^[a-zA-Z]*$/.test(value2);
  }
  function enOrNum(value2) {
    const reg = /^[0-9a-zA-Z]*$/g;
    return reg.test(value2);
  }
  function contains(value2, param) {
    return value2.indexOf(param) >= 0;
  }
  function range$2(value2, param) {
    return value2 >= param[0] && value2 <= param[1];
  }
  function rangeLength(value2, param) {
    return value2.length >= param[0] && value2.length <= param[1];
  }
  function landline(value2) {
    const reg = /^\d{3,4}-\d{7,8}(-\d{3,4})?$/;
    return reg.test(value2);
  }
  function empty(value2) {
    switch (typeof value2) {
      case "undefined":
        return true;
      case "string":
        if (value2.replace(/(^[ \t\n\r]*)|([ \t\n\r]*$)/g, "").length == 0)
          return true;
        break;
      case "boolean":
        if (!value2)
          return true;
        break;
      case "number":
        if (value2 === 0 || isNaN(value2))
          return true;
        break;
      case "object":
        if (value2 === null || value2.length === 0)
          return true;
        for (const i in value2) {
          return false;
        }
        return true;
    }
    return false;
  }
  function jsonString(value2) {
    if (typeof value2 === "string") {
      try {
        const obj = JSON.parse(value2);
        if (typeof obj === "object" && obj) {
          return true;
        }
        return false;
      } catch (e) {
        return false;
      }
    }
    return false;
  }
  function array(value2) {
    if (typeof Array.isArray === "function") {
      return Array.isArray(value2);
    }
    return Object.prototype.toString.call(value2) === "[object Array]";
  }
  function object(value2) {
    return Object.prototype.toString.call(value2) === "[object Object]";
  }
  function code(value2, len = 6) {
    return new RegExp(`^\\d{${len}}$`).test(value2);
  }
  function func(value2) {
    return typeof value2 === "function";
  }
  function promise(value2) {
    return object(value2) && func(value2.then) && func(value2.catch);
  }
  function image(value2) {
    const newValue = value2.split("?")[0];
    const IMAGE_REGEXP = /\.(jpeg|jpg|gif|png|svg|webp|jfif|bmp|dpg)/i;
    return IMAGE_REGEXP.test(newValue);
  }
  function video(value2) {
    const VIDEO_REGEXP = /\.(mp4|mpg|mpeg|dat|asf|avi|rm|rmvb|mov|wmv|flv|mkv|m3u8)/i;
    return VIDEO_REGEXP.test(value2);
  }
  function regExp(o) {
    return o && Object.prototype.toString.call(o) === "[object RegExp]";
  }
  const test = {
    email,
    mobile,
    url,
    date,
    dateISO,
    number,
    digits,
    idCard,
    carNo,
    amount,
    chinese,
    letter,
    enOrNum,
    contains,
    range: range$2,
    rangeLength,
    empty,
    isEmpty: empty,
    jsonString,
    landline,
    object,
    array,
    code,
    func,
    promise,
    video,
    image,
    regExp,
    string: string$1
  };
  function strip(num, precision = 15) {
    return +parseFloat(Number(num).toPrecision(precision));
  }
  function digitLength(num) {
    const eSplit = num.toString().split(/[eE]/);
    const len = (eSplit[0].split(".")[1] || "").length - +(eSplit[1] || 0);
    return len > 0 ? len : 0;
  }
  function float2Fixed(num) {
    if (num.toString().indexOf("e") === -1) {
      return Number(num.toString().replace(".", ""));
    }
    const dLen = digitLength(num);
    return dLen > 0 ? strip(Number(num) * Math.pow(10, dLen)) : Number(num);
  }
  function checkBoundary(num) {
    {
      if (num > Number.MAX_SAFE_INTEGER || num < Number.MIN_SAFE_INTEGER) {
        formatAppLog("warn", "at uni_modules/uview-plus/libs/function/digit.js:45", `${num} 超出了精度限制，结果可能不正确`);
      }
    }
  }
  function iteratorOperation(arr, operation) {
    const [num1, num2, ...others] = arr;
    let res = operation(num1, num2);
    others.forEach((num) => {
      res = operation(res, num);
    });
    return res;
  }
  function times$1(...nums) {
    if (nums.length > 2) {
      return iteratorOperation(nums, times$1);
    }
    const [num1, num2] = nums;
    const num1Changed = float2Fixed(num1);
    const num2Changed = float2Fixed(num2);
    const baseNum = digitLength(num1) + digitLength(num2);
    const leftValue = num1Changed * num2Changed;
    checkBoundary(leftValue);
    return leftValue / Math.pow(10, baseNum);
  }
  function divide(...nums) {
    if (nums.length > 2) {
      return iteratorOperation(nums, divide);
    }
    const [num1, num2] = nums;
    const num1Changed = float2Fixed(num1);
    const num2Changed = float2Fixed(num2);
    checkBoundary(num1Changed);
    checkBoundary(num2Changed);
    return times$1(num1Changed / num2Changed, strip(Math.pow(10, digitLength(num2) - digitLength(num1))));
  }
  function round(num, ratio) {
    const base = Math.pow(10, ratio);
    let result = divide(Math.round(Math.abs(times$1(num, base))), base);
    if (num < 0 && result !== 0) {
      result = times$1(result, -1);
    }
    return result;
  }
  function range$1(min = 0, max = 0, value2 = 0) {
    return Math.max(min, Math.min(max, Number(value2)));
  }
  function getPx(value2, unit = false) {
    if (number(value2)) {
      return unit ? `${value2}px` : Number(value2);
    }
    if (/(rpx|upx)$/.test(value2)) {
      return unit ? `${uni.upx2px(parseInt(value2))}px` : Number(uni.upx2px(parseInt(value2)));
    }
    return unit ? `${parseInt(value2)}px` : parseInt(value2);
  }
  function sleep(value2 = 30) {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve();
      }, value2);
    });
  }
  function os() {
    return uni.getSystemInfoSync().platform.toLowerCase();
  }
  function sys() {
    return uni.getSystemInfoSync();
  }
  function random(min, max) {
    if (min >= 0 && max > 0 && max >= min) {
      const gab = max - min + 1;
      return Math.floor(Math.random() * gab + min);
    }
    return 0;
  }
  function guid(len = 32, firstU = true, radix = null) {
    const chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz".split("");
    const uuid = [];
    radix = radix || chars.length;
    if (len) {
      for (let i = 0; i < len; i++)
        uuid[i] = chars[0 | Math.random() * radix];
    } else {
      let r;
      uuid[8] = uuid[13] = uuid[18] = uuid[23] = "-";
      uuid[14] = "4";
      for (let i = 0; i < 36; i++) {
        if (!uuid[i]) {
          r = 0 | Math.random() * 16;
          uuid[i] = chars[i == 19 ? r & 3 | 8 : r];
        }
      }
    }
    if (firstU) {
      uuid.shift();
      return `u${uuid.join("")}`;
    }
    return uuid.join("");
  }
  function $parent(name = void 0) {
    let parent = this.$parent;
    while (parent) {
      name = name.replace(/up-([a-zA-Z0-9-_]+)/g, "u-$1");
      if (parent.$options && parent.$options.name !== name) {
        parent = parent.$parent;
      } else {
        return parent;
      }
    }
    return false;
  }
  function addStyle(customStyle, target = "object") {
    if (empty(customStyle) || typeof customStyle === "object" && target === "object" || target === "string" && typeof customStyle === "string") {
      return customStyle;
    }
    if (target === "object") {
      customStyle = trim(customStyle);
      const styleArray = customStyle.split(";");
      const style = {};
      for (let i = 0; i < styleArray.length; i++) {
        if (styleArray[i]) {
          const item = styleArray[i].split(":");
          style[trim(item[0])] = trim(item[1]);
        }
      }
      return style;
    }
    let string2 = "";
    if (typeof customStyle === "object") {
      customStyle.forEach((val, i) => {
        const key = i.replace(/([A-Z])/g, "-$1").toLowerCase();
        string2 += `${key}:${val};`;
      });
    }
    return trim(string2);
  }
  function addUnit(value2 = "auto", unit = "") {
    if (!unit) {
      unit = config$1.unit || "px";
    }
    if (unit == "rpx" && number(String(value2))) {
      value2 = value2 * 2;
    }
    value2 = String(value2);
    return number(value2) ? `${value2}${unit}` : value2;
  }
  function deepClone(obj) {
    if ([null, void 0, NaN, false].includes(obj))
      return obj;
    if (typeof obj !== "object" && typeof obj !== "function") {
      return obj;
    }
    const o = array(obj) ? [] : {};
    for (const i in obj) {
      if (obj.hasOwnProperty(i)) {
        o[i] = typeof obj[i] === "object" ? deepClone(obj[i]) : obj[i];
      }
    }
    return o;
  }
  function deepMerge$2(targetOrigin = {}, source = {}) {
    let target = deepClone(targetOrigin);
    if (typeof target !== "object" || typeof source !== "object")
      return false;
    for (const prop in source) {
      if (!source.hasOwnProperty(prop))
        continue;
      if (prop in target) {
        if (source[prop] == null) {
          target[prop] = source[prop];
        } else if (typeof target[prop] !== "object") {
          target[prop] = source[prop];
        } else if (typeof source[prop] !== "object") {
          target[prop] = source[prop];
        } else if (target[prop].concat && source[prop].concat) {
          target[prop] = target[prop].concat(source[prop]);
        } else {
          target[prop] = deepMerge$2(target[prop], source[prop]);
        }
      } else {
        target[prop] = source[prop];
      }
    }
    return target;
  }
  function shallowMerge(target, source = {}) {
    if (typeof target !== "object" || typeof source !== "object")
      return false;
    for (const prop in source) {
      if (!source.hasOwnProperty(prop))
        continue;
      if (prop in target) {
        if (source[prop] == null) {
          target[prop] = source[prop];
        } else if (typeof target[prop] !== "object") {
          target[prop] = source[prop];
        } else if (typeof source[prop] !== "object") {
          target[prop] = source[prop];
        } else if (target[prop].concat && source[prop].concat) {
          target[prop] = target[prop].concat(source[prop]);
        } else {
          target[prop] = shallowMerge(target[prop], source[prop]);
        }
      } else {
        target[prop] = source[prop];
      }
    }
    return target;
  }
  function error(err) {
    {
      formatAppLog("error", "at uni_modules/uview-plus/libs/function/index.js:279", `uView提示：${err}`);
    }
  }
  function randomArray(array3 = []) {
    return array3.sort(() => Math.random() - 0.5);
  }
  if (!String.prototype.padStart) {
    String.prototype.padStart = function(maxLength, fillString = " ") {
      if (Object.prototype.toString.call(fillString) !== "[object String]") {
        throw new TypeError(
          "fillString must be String"
        );
      }
      const str = this;
      if (str.length >= maxLength)
        return String(str);
      const fillLength = maxLength - str.length;
      let times2 = Math.ceil(fillLength / fillString.length);
      while (times2 >>= 1) {
        fillString += fillString;
        if (times2 === 1) {
          fillString += fillString;
        }
      }
      return fillString.slice(0, fillLength) + str;
    };
  }
  function timeFormat(dateTime = null, formatStr = "yyyy-mm-dd") {
    let date3;
    if (!dateTime) {
      date3 = /* @__PURE__ */ new Date();
    } else if (/^\d{10}$/.test(dateTime.toString().trim())) {
      date3 = new Date(dateTime * 1e3);
    } else if (typeof dateTime === "string" && /^\d+$/.test(dateTime.trim())) {
      date3 = new Date(Number(dateTime));
    } else {
      date3 = new Date(
        typeof dateTime === "string" ? dateTime.replace(/-/g, "/") : dateTime
      );
    }
    const timeSource = {
      "y": date3.getFullYear().toString(),
      // 年
      "m": (date3.getMonth() + 1).toString().padStart(2, "0"),
      // 月
      "d": date3.getDate().toString().padStart(2, "0"),
      // 日
      "h": date3.getHours().toString().padStart(2, "0"),
      // 时
      "M": date3.getMinutes().toString().padStart(2, "0"),
      // 分
      "s": date3.getSeconds().toString().padStart(2, "0")
      // 秒
      // 有其他格式化字符需求可以继续添加，必须转化成字符串
    };
    for (const key in timeSource) {
      const [ret] = new RegExp(`${key}+`).exec(formatStr) || [];
      if (ret) {
        const beginIndex = key === "y" && ret.length === 2 ? 2 : 0;
        formatStr = formatStr.replace(ret, timeSource[key].slice(beginIndex));
      }
    }
    return formatStr;
  }
  function timeFrom(timestamp = null, format2 = "yyyy-mm-dd") {
    if (timestamp == null)
      timestamp = Number(/* @__PURE__ */ new Date());
    timestamp = parseInt(timestamp);
    if (timestamp.toString().length == 10)
      timestamp *= 1e3;
    let timer = (/* @__PURE__ */ new Date()).getTime() - timestamp;
    timer = parseInt(timer / 1e3);
    let tips = "";
    switch (true) {
      case timer < 300:
        tips = "刚刚";
        break;
      case (timer >= 300 && timer < 3600):
        tips = `${parseInt(timer / 60)}分钟前`;
        break;
      case (timer >= 3600 && timer < 86400):
        tips = `${parseInt(timer / 3600)}小时前`;
        break;
      case (timer >= 86400 && timer < 2592e3):
        tips = `${parseInt(timer / 86400)}天前`;
        break;
      default:
        if (format2 === false) {
          if (timer >= 2592e3 && timer < 365 * 86400) {
            tips = `${parseInt(timer / (86400 * 30))}个月前`;
          } else {
            tips = `${parseInt(timer / (86400 * 365))}年前`;
          }
        } else {
          tips = timeFormat(timestamp, format2);
        }
    }
    return tips;
  }
  function trim(str, pos = "both") {
    str = String(str);
    if (pos == "both") {
      return str.replace(/^\s+|\s+$/g, "");
    }
    if (pos == "left") {
      return str.replace(/^\s*/, "");
    }
    if (pos == "right") {
      return str.replace(/(\s*$)/g, "");
    }
    if (pos == "all") {
      return str.replace(/\s+/g, "");
    }
    return str;
  }
  function queryParams(data = {}, isPrefix = true, arrayFormat = "brackets") {
    const prefix = isPrefix ? "?" : "";
    const _result = [];
    if (["indices", "brackets", "repeat", "comma"].indexOf(arrayFormat) == -1)
      arrayFormat = "brackets";
    for (const key in data) {
      const value2 = data[key];
      if (["", void 0, null].indexOf(value2) >= 0) {
        continue;
      }
      if (value2.constructor === Array) {
        switch (arrayFormat) {
          case "indices":
            for (let i = 0; i < value2.length; i++) {
              _result.push(`${key}[${i}]=${value2[i]}`);
            }
            break;
          case "brackets":
            value2.forEach((_value) => {
              _result.push(`${key}[]=${_value}`);
            });
            break;
          case "repeat":
            value2.forEach((_value) => {
              _result.push(`${key}=${_value}`);
            });
            break;
          case "comma":
            let commaStr = "";
            value2.forEach((_value) => {
              commaStr += (commaStr ? "," : "") + _value;
            });
            _result.push(`${key}=${commaStr}`);
            break;
          default:
            value2.forEach((_value) => {
              _result.push(`${key}[]=${_value}`);
            });
        }
      } else {
        _result.push(`${key}=${value2}`);
      }
    }
    return _result.length ? prefix + _result.join("&") : "";
  }
  function toast(title, duration = 2e3) {
    uni.showToast({
      title: String(title),
      icon: "none",
      duration
    });
  }
  function type2icon(type2 = "success", fill = false) {
    if (["primary", "info", "error", "warning", "success"].indexOf(type2) == -1)
      type2 = "success";
    let iconName = "";
    switch (type2) {
      case "primary":
        iconName = "info-circle";
        break;
      case "info":
        iconName = "info-circle";
        break;
      case "error":
        iconName = "close-circle";
        break;
      case "warning":
        iconName = "error-circle";
        break;
      case "success":
        iconName = "checkmark-circle";
        break;
      default:
        iconName = "checkmark-circle";
    }
    if (fill)
      iconName += "-fill";
    return iconName;
  }
  function priceFormat(number3, decimals = 0, decimalPoint = ".", thousandsSeparator = ",") {
    number3 = `${number3}`.replace(/[^0-9+-Ee.]/g, "");
    const n = !isFinite(+number3) ? 0 : +number3;
    const prec = !isFinite(+decimals) ? 0 : Math.abs(decimals);
    const sep = typeof thousandsSeparator === "undefined" ? "," : thousandsSeparator;
    const dec = typeof decimalPoint === "undefined" ? "." : decimalPoint;
    let s = "";
    s = (prec ? round(n, prec) + "" : `${Math.round(n)}`).split(".");
    const re = /(-?\d+)(\d{3})/;
    while (re.test(s[0])) {
      s[0] = s[0].replace(re, `$1${sep}$2`);
    }
    if ((s[1] || "").length < prec) {
      s[1] = s[1] || "";
      s[1] += new Array(prec - s[1].length + 1).join("0");
    }
    return s.join(dec);
  }
  function getDuration(value2, unit = true) {
    const valueNum = parseInt(value2);
    if (unit) {
      if (/s$/.test(value2))
        return value2;
      return value2 > 30 ? `${value2}ms` : `${value2}s`;
    }
    if (/ms$/.test(value2))
      return valueNum;
    if (/s$/.test(value2))
      return valueNum > 30 ? valueNum : valueNum * 1e3;
    return valueNum;
  }
  function padZero(value2) {
    return `00${value2}`.slice(-2);
  }
  function formValidate(instance, event) {
    const formItem = $parent.call(instance, "u-form-item");
    const form = $parent.call(instance, "u-form");
    if (formItem && form) {
      form.validateField(formItem.prop, () => {
      }, event);
    }
  }
  function getProperty(obj, key) {
    if (typeof obj !== "object" || null == obj) {
      return "";
    }
    if (typeof key !== "string" || key === "") {
      return "";
    }
    if (key.indexOf(".") !== -1) {
      const keys = key.split(".");
      let firstObj = obj[keys[0]] || {};
      for (let i = 1; i < keys.length; i++) {
        if (firstObj) {
          firstObj = firstObj[keys[i]];
        }
      }
      return firstObj;
    }
    return obj[key];
  }
  function setProperty(obj, key, value2) {
    if (typeof obj !== "object" || null == obj) {
      return;
    }
    const inFn = function(_obj, keys, v) {
      if (keys.length === 1) {
        _obj[keys[0]] = v;
        return;
      }
      while (keys.length > 1) {
        const k = keys[0];
        if (!_obj[k] || typeof _obj[k] !== "object") {
          _obj[k] = {};
        }
        keys.shift();
        inFn(_obj[k], keys, v);
      }
    };
    if (typeof key !== "string" || key === "")
      ;
    else if (key.indexOf(".") !== -1) {
      const keys = key.split(".");
      inFn(obj, keys, value2);
    } else {
      obj[key] = value2;
    }
  }
  function page() {
    const pages2 = getCurrentPages();
    return `/${pages2[pages2.length - 1].route || ""}`;
  }
  function pages() {
    const pages2 = getCurrentPages();
    return pages2;
  }
  function getValueByPath(obj, path) {
    const pathArr = path.split(".");
    return pathArr.reduce((acc, curr) => {
      return acc && acc[curr] !== void 0 ? acc[curr] : void 0;
    }, obj);
  }
  const index$3 = {
    range: range$1,
    getPx,
    sleep,
    os,
    sys,
    random,
    guid,
    $parent,
    addStyle,
    addUnit,
    deepClone,
    deepMerge: deepMerge$2,
    shallowMerge,
    error,
    randomArray,
    timeFormat,
    timeFrom,
    trim,
    queryParams,
    toast,
    type2icon,
    priceFormat,
    getDuration,
    padZero,
    formValidate,
    getProperty,
    setProperty,
    page,
    pages,
    getValueByPath
    // setConfig
  };
  class Router {
    constructor() {
      this.config = {
        type: "navigateTo",
        url: "",
        delta: 1,
        // navigateBack页面后退时,回退的层数
        params: {},
        // 传递的参数
        animationType: "pop-in",
        // 窗口动画,只在APP有效
        animationDuration: 300,
        // 窗口动画持续时间,单位毫秒,只在APP有效
        intercept: false
        // 是否需要拦截
      };
      this.route = this.route.bind(this);
    }
    // 判断url前面是否有"/"，如果没有则加上，否则无法跳转
    addRootPath(url2) {
      return url2[0] === "/" ? url2 : `/${url2}`;
    }
    // 整合路由参数
    mixinParam(url2, params) {
      url2 = url2 && this.addRootPath(url2);
      let query = "";
      if (/.*\/.*\?.*=.*/.test(url2)) {
        query = queryParams(params, false);
        return url2 += `&${query}`;
      }
      query = queryParams(params);
      return url2 += query;
    }
    // 对外的方法名称
    async route(options = {}, params = {}) {
      let mergeConfig2 = {};
      if (typeof options === "string") {
        mergeConfig2.url = this.mixinParam(options, params);
        mergeConfig2.type = "navigateTo";
      } else {
        mergeConfig2 = deepMerge$2(this.config, options);
        mergeConfig2.url = this.mixinParam(options.url, options.params);
      }
      if (mergeConfig2.url === page())
        return;
      if (params.intercept) {
        this.config.intercept = params.intercept;
      }
      mergeConfig2.params = params;
      mergeConfig2 = deepMerge$2(this.config, mergeConfig2);
      if (typeof uni.$u.routeIntercept === "function") {
        const isNext = await new Promise((resolve, reject) => {
          uni.$u.routeIntercept(mergeConfig2, resolve);
        });
        isNext && this.openPage(mergeConfig2);
      } else {
        this.openPage(mergeConfig2);
      }
    }
    // 执行路由跳转
    openPage(config2) {
      const {
        url: url2,
        type: type2,
        delta,
        animationType,
        animationDuration
      } = config2;
      if (config2.type == "navigateTo" || config2.type == "to") {
        uni.navigateTo({
          url: url2,
          animationType,
          animationDuration
        });
      }
      if (config2.type == "redirectTo" || config2.type == "redirect") {
        uni.redirectTo({
          url: url2
        });
      }
      if (config2.type == "switchTab" || config2.type == "tab") {
        uni.switchTab({
          url: url2
        });
      }
      if (config2.type == "reLaunch" || config2.type == "launch") {
        uni.reLaunch({
          url: url2
        });
      }
      if (config2.type == "navigateBack" || config2.type == "back") {
        uni.navigateBack({
          delta
        });
      }
    }
  }
  const route = new Router().route;
  const mixin = defineMixin({
    // 定义每个组件都可能需要用到的外部样式以及类名
    props: {
      // 每个组件都有的父组件传递的样式，可以为字符串或者对象形式
      customStyle: {
        type: [Object, String],
        default: () => ({})
      },
      customClass: {
        type: String,
        default: ""
      },
      // 跳转的页面路径
      url: {
        type: String,
        default: ""
      },
      // 页面跳转的类型
      linkType: {
        type: String,
        default: "navigateTo"
      }
    },
    data() {
      return {};
    },
    onLoad() {
      this.$u.getRect = this.$uGetRect;
    },
    created() {
      this.$u.getRect = this.$uGetRect;
    },
    computed: {
      // 在2.x版本中，将会把$u挂载到uni对象下，导致在模板中无法使用uni.$u.xxx形式
      // 所以这里通过computed计算属性将其附加到this.$u上，就可以在模板或者js中使用uni.$u.xxx
      // 只在nvue环境通过此方式引入完整的$u，其他平台会出现性能问题，非nvue则按需引入（主要原因是props过大）
      $u() {
        return deepMerge$2(uni.$u, {
          props: void 0,
          http: void 0,
          mixin: void 0
        });
      },
      /**
       * 生成bem规则类名
       * 由于微信小程序，H5，nvue之间绑定class的差异，无法通过:class="[bem()]"的形式进行同用
       * 故采用如下折中做法，最后返回的是数组（一般平台）或字符串（支付宝和字节跳动平台），类似['a', 'b', 'c']或'a b c'的形式
       * @param {String} name 组件名称
       * @param {Array} fixed 一直会存在的类名
       * @param {Array} change 会根据变量值为true或者false而出现或者隐藏的类名
       * @returns {Array|string}
       */
      bem() {
        return function(name, fixed, change) {
          const prefix = `u-${name}--`;
          const classes = {};
          if (fixed) {
            fixed.map((item) => {
              classes[prefix + this[item]] = true;
            });
          }
          if (change) {
            change.map((item) => {
              this[item] ? classes[prefix + item] = this[item] : delete classes[prefix + item];
            });
          }
          return Object.keys(classes);
        };
      }
    },
    methods: {
      // 跳转某一个页面
      openPage(urlKey = "url") {
        const url2 = this[urlKey];
        if (url2) {
          route({ type: this.linkType, url: url2 });
        }
      },
      navTo(url2 = "", linkType = "navigateTo") {
        route({ type: this.linkType, url: url2 });
      },
      // 查询节点信息
      // 目前此方法在支付宝小程序中无法获取组件跟接点的尺寸，为支付宝的bug(2020-07-21)
      // 解决办法为在组件根部再套一个没有任何作用的view元素
      $uGetRect(selector, all) {
        return new Promise((resolve) => {
          uni.createSelectorQuery().in(this)[all ? "selectAll" : "select"](selector).boundingClientRect((rect) => {
            if (all && Array.isArray(rect) && rect.length) {
              resolve(rect);
            }
            if (!all && rect) {
              resolve(rect);
            }
          }).exec();
        });
      },
      getParentData(parentName = "") {
        if (!this.parent)
          this.parent = {};
        this.parent = $parent.call(this, parentName);
        if (this.parent.children) {
          this.parent.children.indexOf(this) === -1 && this.parent.children.push(this);
        }
        if (this.parent && this.parentData) {
          Object.keys(this.parentData).map((key) => {
            this.parentData[key] = this.parent[key];
          });
        }
      },
      // 阻止事件冒泡
      preventEvent(e) {
        e && typeof e.stopPropagation === "function" && e.stopPropagation();
      },
      // 空操作
      noop(e) {
        this.preventEvent(e);
      }
    },
    onReachBottom() {
      uni.$emit("uOnReachBottom");
    },
    beforeUnmount() {
      if (this.parent && test.array(this.parent.children)) {
        const childrenList = this.parent.children;
        childrenList.map((child, index2) => {
          if (child === this) {
            childrenList.splice(index2, 1);
          }
        });
      }
    }
  });
  const _sfc_main$1v = {
    name: "u-icon",
    data() {
      return {};
    },
    emits: ["click"],
    mixins: [mpMixin, mixin, props$B],
    computed: {
      uClasses() {
        let classes = [];
        classes.push(this.customPrefix + "-" + this.name);
        if (this.customPrefix == "uicon") {
          classes.push("u-iconfont");
        } else {
          classes.push(this.customPrefix);
        }
        if (this.color && config$1.type.includes(this.color))
          classes.push("u-icon__icon--" + this.color);
        return classes;
      },
      iconStyle() {
        let style = {};
        style = {
          fontSize: addUnit(this.size),
          lineHeight: addUnit(this.size),
          fontWeight: this.bold ? "bold" : "normal",
          // 某些特殊情况需要设置一个到顶部的距离，才能更好的垂直居中
          top: addUnit(this.top)
        };
        if (this.color && !config$1.type.includes(this.color))
          style.color = this.color;
        return style;
      },
      // 判断传入的name属性，是否图片路径，只要带有"/"均认为是图片形式
      isImg() {
        return this.name.indexOf("/") !== -1;
      },
      imgStyle() {
        let style = {};
        style.width = this.width ? addUnit(this.width) : addUnit(this.size);
        style.height = this.height ? addUnit(this.height) : addUnit(this.size);
        return style;
      },
      // 通过图标名，查找对应的图标
      icon() {
        if (this.customPrefix !== "uicon")
          return "";
        return icons["uicon-" + this.name] || this.name;
      }
    },
    methods: {
      addStyle,
      addUnit,
      clickHandler(e) {
        this.$emit("click", this.index);
        this.stop && this.preventEvent(e);
      }
    }
  };
  function _sfc_render$1u(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock(
      "view",
      {
        class: vue.normalizeClass(["u-icon", ["u-icon--" + _ctx.labelPos]]),
        onClick: _cache[0] || (_cache[0] = (...args) => $options.clickHandler && $options.clickHandler(...args))
      },
      [
        $options.isImg ? (vue.openBlock(), vue.createElementBlock("image", {
          key: 0,
          class: "u-icon__img",
          src: _ctx.name,
          mode: _ctx.imgMode,
          style: vue.normalizeStyle([$options.imgStyle, $options.addStyle(_ctx.customStyle)])
        }, null, 12, ["src", "mode"])) : (vue.openBlock(), vue.createElementBlock("text", {
          key: 1,
          class: vue.normalizeClass(["u-icon__icon", $options.uClasses]),
          style: vue.normalizeStyle([$options.iconStyle, $options.addStyle(_ctx.customStyle)]),
          "hover-class": _ctx.hoverClass
        }, vue.toDisplayString($options.icon), 15, ["hover-class"])),
        vue.createCommentVNode(' 这里进行空字符串判断，如果仅仅是v-if="label"，可能会出现传递0的时候，结果也无法显示 '),
        _ctx.label !== "" ? (vue.openBlock(), vue.createElementBlock(
          "text",
          {
            key: 2,
            class: "u-icon__label",
            style: vue.normalizeStyle({
              color: _ctx.labelColor,
              fontSize: $options.addUnit(_ctx.labelSize),
              marginLeft: _ctx.labelPos == "right" ? $options.addUnit(_ctx.space) : 0,
              marginTop: _ctx.labelPos == "bottom" ? $options.addUnit(_ctx.space) : 0,
              marginRight: _ctx.labelPos == "left" ? $options.addUnit(_ctx.space) : 0,
              marginBottom: _ctx.labelPos == "top" ? $options.addUnit(_ctx.space) : 0
            })
          },
          vue.toDisplayString(_ctx.label),
          5
          /* TEXT, STYLE */
        )) : vue.createCommentVNode("v-if", true)
      ],
      2
      /* CLASS */
    );
  }
  const __easycom_1$b = /* @__PURE__ */ _export_sfc(_sfc_main$1v, [["render", _sfc_render$1u], ["__scopeId", "data-v-ac70166d"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-icon/u-icon.vue"]]);
  const props$A = defineMixin({
    props: {
      // 文字颜色
      color: {
        type: String,
        default: () => props$C.link.color
      },
      // 字体大小，单位px
      fontSize: {
        type: [String, Number],
        default: () => props$C.link.fontSize
      },
      // 是否显示下划线
      underLine: {
        type: Boolean,
        default: () => props$C.link.underLine
      },
      // 要跳转的链接
      href: {
        type: String,
        default: () => props$C.link.href
      },
      // 小程序中复制到粘贴板的提示语
      mpTips: {
        type: String,
        default: () => props$C.link.mpTips
      },
      // 下划线颜色
      lineColor: {
        type: String,
        default: () => props$C.link.lineColor
      },
      // 超链接的问题，不使用slot形式传入，是因为nvue下无法修改颜色
      text: {
        type: String,
        default: () => props$C.link.text
      }
    }
  });
  const _sfc_main$1u = {
    name: "u-link",
    mixins: [mpMixin, mixin, props$A],
    computed: {
      linkStyle() {
        const style = {
          color: this.color,
          fontSize: addUnit(this.fontSize),
          // line-height设置为比字体大小多2px
          lineHeight: addUnit(getPx(this.fontSize) + 2),
          textDecoration: this.underLine ? "underline" : "none"
        };
        return style;
      }
    },
    emits: ["click"],
    methods: {
      addStyle,
      openLink() {
        plus.runtime.openURL(this.href);
        this.$emit("click");
      }
    }
  };
  function _sfc_render$1t(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock(
      "text",
      {
        class: "u-link",
        onClick: _cache[0] || (_cache[0] = vue.withModifiers((...args) => $options.openLink && $options.openLink(...args), ["stop"])),
        style: vue.normalizeStyle([$options.linkStyle, $options.addStyle(_ctx.customStyle)])
      },
      vue.toDisplayString(_ctx.text),
      5
      /* TEXT, STYLE */
    );
  }
  const __easycom_1$a = /* @__PURE__ */ _export_sfc(_sfc_main$1u, [["render", _sfc_render$1t], ["__scopeId", "data-v-12f6646d"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-link/u-link.vue"]]);
  const props$z = defineMixin({
    props: {
      // 主题颜色
      type: {
        type: String,
        default: () => props$C.text.type
      },
      // 是否显示
      show: {
        type: Boolean,
        default: () => props$C.text.show
      },
      // 显示的值
      text: {
        type: [String, Number],
        default: () => props$C.text.text
      },
      // 前置图标
      prefixIcon: {
        type: String,
        default: () => props$C.text.prefixIcon
      },
      // 后置图标
      suffixIcon: {
        type: String,
        default: () => props$C.text.suffixIcon
      },
      // 文本处理的匹配模式
      // text-普通文本，price-价格，phone-手机号，name-姓名，date-日期，link-超链接
      mode: {
        type: String,
        default: () => props$C.text.mode
      },
      // mode=link下，配置的链接
      href: {
        type: String,
        default: () => props$C.text.href
      },
      // 格式化规则
      format: {
        type: [String, Function],
        default: () => props$C.text.format
      },
      // mode=phone时，点击文本是否拨打电话
      call: {
        type: Boolean,
        default: () => props$C.text.call
      },
      // 小程序的打开方式
      openType: {
        type: String,
        default: () => props$C.text.openType
      },
      // 是否粗体，默认normal
      bold: {
        type: Boolean,
        default: () => props$C.text.bold
      },
      // 是否块状
      block: {
        type: Boolean,
        default: () => props$C.text.block
      },
      // 文本显示的行数，如果设置，超出此行数，将会显示省略号
      lines: {
        type: [String, Number],
        default: () => props$C.text.lines
      },
      // 文本颜色
      color: {
        type: String,
        default: () => props$C.text.color
      },
      // 字体大小
      size: {
        type: [String, Number],
        default: () => props$C.text.size
      },
      // 图标的样式
      iconStyle: {
        type: [Object, String],
        default: () => props$C.text.iconStyle
      },
      // 文字装饰，下划线，中划线等，可选值 none|underline|line-through
      decoration: {
        tepe: String,
        default: () => props$C.text.decoration
      },
      // 外边距，对象、字符串，数值形式均可
      margin: {
        type: [Object, String, Number],
        default: () => props$C.text.margin
      },
      // 文本行高
      lineHeight: {
        type: [String, Number],
        default: () => props$C.text.lineHeight
      },
      // 文本对齐方式，可选值left|center|right
      align: {
        type: String,
        default: () => props$C.text.align
      },
      // 文字换行，可选值break-word|normal|anywhere
      wordWrap: {
        type: String,
        default: () => props$C.text.wordWrap
      }
    }
  });
  const value = {
    computed: {
      // 经处理后需要显示的值
      value() {
        const {
          text,
          mode,
          format: format2,
          href
        } = this;
        if (mode === "price") {
          if (!/^\d+(\.\d+)?$/.test(text)) {
            error("金额模式下，text参数需要为金额格式");
          }
          if (test.func(format2)) {
            return format2(text);
          }
          return priceFormat(text, 2);
        }
        if (mode === "date") {
          !test.date(text) && error("日期模式下，text参数需要为日期或时间戳格式");
          if (test.func(format2)) {
            return format2(text);
          }
          if (format2) {
            return timeFormat(text, format2);
          }
          return timeFormat(text, "yyyy-mm-dd");
        }
        if (mode === "phone") {
          if (test.func(format2)) {
            return format2(text);
          }
          if (format2 === "encrypt") {
            return `${text.substr(0, 3)}****${text.substr(7)}`;
          }
          return text;
        }
        if (mode === "name") {
          !(typeof text === "string") && error("姓名模式下，text参数需要为字符串格式");
          if (test.func(format2)) {
            return format2(text);
          }
          if (format2 === "encrypt") {
            return this.formatName(text);
          }
          return text;
        }
        if (mode === "link") {
          !test.url(href) && error("超链接模式下，href参数需要为URL格式");
          return text;
        }
        return text;
      }
    },
    methods: {
      // 默认的姓名脱敏规则
      formatName(name) {
        let value2 = "";
        if (name.length === 2) {
          value2 = name.substr(0, 1) + "*";
        } else if (name.length > 2) {
          let char = "";
          for (let i = 0, len = name.length - 2; i < len; i++) {
            char += "*";
          }
          value2 = name.substr(0, 1) + char + name.substr(-1, 1);
        } else {
          value2 = name;
        }
        return value2;
      }
    }
  };
  const _sfc_main$1t = {
    name: "up-text",
    mixins: [mpMixin, mixin, value, props$z],
    emits: ["click"],
    computed: {
      valueStyle() {
        const style = {
          textDecoration: this.decoration,
          fontWeight: this.bold ? "bold" : "normal",
          wordWrap: this.wordWrap,
          fontSize: addUnit(this.size)
        };
        !this.type && (style.color = this.color);
        this.isNvue && this.lines && (style.lines = this.lines);
        this.lineHeight && (style.lineHeight = addUnit(this.lineHeight));
        !this.isNvue && this.block && (style.display = "block");
        return deepMerge$2(style, addStyle(this.customStyle));
      },
      isNvue() {
        let nvue = false;
        return nvue;
      },
      isMp() {
        let mp = false;
        return mp;
      }
    },
    data() {
      return {};
    },
    methods: {
      addStyle,
      clickHandler(e) {
        if (this.call && this.mode === "phone") {
          uni.makePhoneCall({
            phoneNumber: this.text
          });
        }
        this.$emit("click", e);
      }
    }
  };
  function _sfc_render$1s(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    const _component_u_link = resolveEasycom(vue.resolveDynamicComponent("u-link"), __easycom_1$a);
    return _ctx.show ? (vue.openBlock(), vue.createElementBlock(
      "view",
      {
        key: 0,
        class: vue.normalizeClass(["u-text", [_ctx.customClass]]),
        style: vue.normalizeStyle({
          margin: _ctx.margin,
          justifyContent: _ctx.align === "left" ? "flex-start" : _ctx.align === "center" ? "center" : "flex-end"
        }),
        onClick: _cache[6] || (_cache[6] = (...args) => $options.clickHandler && $options.clickHandler(...args))
      },
      [
        _ctx.mode === "price" ? (vue.openBlock(), vue.createElementBlock(
          "text",
          {
            key: 0,
            class: vue.normalizeClass(["u-text__price", _ctx.type && `u-text__value--${_ctx.type}`]),
            style: vue.normalizeStyle([$options.valueStyle])
          },
          "￥",
          6
          /* CLASS, STYLE */
        )) : vue.createCommentVNode("v-if", true),
        _ctx.prefixIcon ? (vue.openBlock(), vue.createElementBlock("view", {
          key: 1,
          class: "u-text__prefix-icon"
        }, [
          vue.createVNode(_component_u_icon, {
            name: _ctx.prefixIcon,
            customStyle: $options.addStyle(_ctx.iconStyle)
          }, null, 8, ["name", "customStyle"])
        ])) : vue.createCommentVNode("v-if", true),
        _ctx.mode === "link" ? (vue.openBlock(), vue.createBlock(_component_u_link, {
          key: 2,
          class: vue.normalizeClass(["u-text__value", [_ctx.type && `u-text__value--${_ctx.type}`, _ctx.lines && `u-line-${_ctx.lines}`]]),
          style: vue.normalizeStyle({ fontWeight: $options.valueStyle.fontWeight, wordWrap: $options.valueStyle.wordWrap, fontSize: $options.valueStyle.fontSize }),
          text: _ctx.value,
          href: _ctx.href,
          underLine: ""
        }, null, 8, ["style", "class", "text", "href"])) : _ctx.openType && $options.isMp ? (vue.openBlock(), vue.createElementBlock("button", {
          key: 3,
          class: "u-reset-button u-text__value",
          style: vue.normalizeStyle([$options.valueStyle]),
          "data-index": _ctx.index,
          openType: _ctx.openType,
          onGetuserinfo: _cache[0] || (_cache[0] = (...args) => _ctx.onGetUserInfo && _ctx.onGetUserInfo(...args)),
          onContact: _cache[1] || (_cache[1] = (...args) => _ctx.onContact && _ctx.onContact(...args)),
          onGetphonenumber: _cache[2] || (_cache[2] = (...args) => _ctx.onGetPhoneNumber && _ctx.onGetPhoneNumber(...args)),
          onError: _cache[3] || (_cache[3] = (...args) => _ctx.onError && _ctx.onError(...args)),
          onLaunchapp: _cache[4] || (_cache[4] = (...args) => _ctx.onLaunchApp && _ctx.onLaunchApp(...args)),
          onOpensetting: _cache[5] || (_cache[5] = (...args) => _ctx.onOpenSetting && _ctx.onOpenSetting(...args)),
          lang: _ctx.lang,
          "session-from": _ctx.sessionFrom,
          "send-message-title": _ctx.sendMessageTitle,
          "send-message-path": _ctx.sendMessagePath,
          "send-message-img": _ctx.sendMessageImg,
          "show-message-card": _ctx.showMessageCard,
          "app-parameter": _ctx.appParameter
        }, vue.toDisplayString(_ctx.value), 45, ["data-index", "openType", "lang", "session-from", "send-message-title", "send-message-path", "send-message-img", "show-message-card", "app-parameter"])) : (vue.openBlock(), vue.createElementBlock(
          "text",
          {
            key: 4,
            class: vue.normalizeClass(["u-text__value", [
              _ctx.type && `u-text__value--${_ctx.type}`,
              _ctx.lines && `u-line-${_ctx.lines}`
            ]]),
            style: vue.normalizeStyle([$options.valueStyle])
          },
          vue.toDisplayString(_ctx.value),
          7
          /* TEXT, CLASS, STYLE */
        )),
        _ctx.suffixIcon ? (vue.openBlock(), vue.createElementBlock("view", {
          key: 5,
          class: "u-text__suffix-icon"
        }, [
          vue.createVNode(_component_u_icon, {
            name: _ctx.suffixIcon,
            customStyle: $options.addStyle(_ctx.iconStyle)
          }, null, 8, ["name", "customStyle"])
        ])) : vue.createCommentVNode("v-if", true)
      ],
      6
      /* CLASS, STYLE */
    )) : vue.createCommentVNode("v-if", true);
  }
  const __easycom_1$9 = /* @__PURE__ */ _export_sfc(_sfc_main$1t, [["render", _sfc_render$1s], ["__scopeId", "data-v-0a574502"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-text/u-text.vue"]]);
  const props$y = defineMixin({
    props: {
      // 头像图片路径(不能为相对路径)
      src: {
        type: String,
        default: () => props$C.avatar.src
      },
      // 头像形状，circle-圆形，square-方形
      shape: {
        type: String,
        default: () => props$C.avatar.shape
      },
      // 头像尺寸
      size: {
        type: [String, Number],
        default: () => props$C.avatar.size
      },
      // 裁剪模式
      mode: {
        type: String,
        default: () => props$C.avatar.mode
      },
      // 显示的文字
      text: {
        type: String,
        default: () => props$C.avatar.text
      },
      // 背景色
      bgColor: {
        type: String,
        default: () => props$C.avatar.bgColor
      },
      // 文字颜色
      color: {
        type: String,
        default: () => props$C.avatar.color
      },
      // 文字大小
      fontSize: {
        type: [String, Number],
        default: () => props$C.avatar.fontSize
      },
      // 显示的图标
      icon: {
        type: String,
        default: () => props$C.avatar.icon
      },
      // 显示小程序头像，只对百度，微信，QQ小程序有效
      mpAvatar: {
        type: Boolean,
        default: () => props$C.avatar.mpAvatar
      },
      // 是否使用随机背景色
      randomBgColor: {
        type: Boolean,
        default: () => props$C.avatar.randomBgColor
      },
      // 加载失败的默认头像(组件有内置默认图片)
      defaultUrl: {
        type: String,
        default: () => props$C.avatar.defaultUrl
      },
      // 如果配置了randomBgColor为true，且配置了此值，则从默认的背景色数组中取出对应索引的颜色值，取值0-19之间
      colorIndex: {
        type: [String, Number],
        // 校验参数规则，索引在0-19之间
        validator(n) {
          return test.range(n, [0, 19]) || n === "";
        },
        default: () => props$C.avatar.colorIndex
      },
      // 组件标识符
      name: {
        type: String,
        default: () => props$C.avatar.name
      }
    }
  });
  const base64Avatar = "data:image/jpg;base64,/9j/4QAYRXhpZgAASUkqAAgAAAAAAAAAAAAAAP/sABFEdWNreQABAAQAAAA8AAD/4QMraHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wLwA8P3hwYWNrZXQgYmVnaW49Iu+7vyIgaWQ9Ilc1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCI/PiA8eDp4bXBtZXRhIHhtbG5zOng9ImFkb2JlOm5zOm1ldGEvIiB4OnhtcHRrPSJBZG9iZSBYTVAgQ29yZSA1LjMtYzAxMSA2Ni4xNDU2NjEsIDIwMTIvMDIvMDYtMTQ6NTY6MjcgICAgICAgICI+IDxyZGY6UkRGIHhtbG5zOnJkZj0iaHR0cDovL3d3dy53My5vcmcvMTk5OS8wMi8yMi1yZGYtc3ludGF4LW5zIyI+IDxyZGY6RGVzY3JpcHRpb24gcmRmOmFib3V0PSIiIHhtbG5zOnhtcD0iaHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wLyIgeG1sbnM6eG1wTU09Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC9tbS8iIHhtbG5zOnN0UmVmPSJodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvc1R5cGUvUmVzb3VyY2VSZWYjIiB4bXA6Q3JlYXRvclRvb2w9IkFkb2JlIFBob3Rvc2hvcCBDUzYgKFdpbmRvd3MpIiB4bXBNTTpJbnN0YW5jZUlEPSJ4bXAuaWlkOjREMEQwRkY0RjgwNDExRUE5OTY2RDgxODY3NkJFODMxIiB4bXBNTTpEb2N1bWVudElEPSJ4bXAuZGlkOjREMEQwRkY1RjgwNDExRUE5OTY2RDgxODY3NkJFODMxIj4gPHhtcE1NOkRlcml2ZWRGcm9tIHN0UmVmOmluc3RhbmNlSUQ9InhtcC5paWQ6NEQwRDBGRjJGODA0MTFFQTk5NjZEODE4Njc2QkU4MzEiIHN0UmVmOmRvY3VtZW50SUQ9InhtcC5kaWQ6NEQwRDBGRjNGODA0MTFFQTk5NjZEODE4Njc2QkU4MzEiLz4gPC9yZGY6RGVzY3JpcHRpb24+IDwvcmRmOlJERj4gPC94OnhtcG1ldGE+IDw/eHBhY2tldCBlbmQ9InIiPz7/7gAOQWRvYmUAZMAAAAAB/9sAhAAGBAQEBQQGBQUGCQYFBgkLCAYGCAsMCgoLCgoMEAwMDAwMDBAMDg8QDw4MExMUFBMTHBsbGxwfHx8fHx8fHx8fAQcHBw0MDRgQEBgaFREVGh8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx//wAARCADIAMgDAREAAhEBAxEB/8QAcQABAQEAAwEBAAAAAAAAAAAAAAUEAQMGAgcBAQAAAAAAAAAAAAAAAAAAAAAQAAIBAwICBgkDBQAAAAAAAAABAhEDBCEFMVFBYXGREiKBscHRMkJSEyOh4XLxYjNDFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8A/fAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHbHFyZ/Dam+yLA+Z2L0Pjtyj2poD4AAAAAAAAAAAAAAAAAAAAAAAAKWFs9y6lcvvwQeqj8z9wFaziY1n/HbUX9XF97A7QAGXI23EvJ1goyfzR0YEfN269jeZ+a03pNe0DIAAAAAAAAAAAAAAAAAAAACvtO3RcVkXlWutuL9YFYAAAAAOJRjKLjJVi9GmB5/csH/mu1h/in8PU+QGMAAAAAAAAAAAAAAAAAAaMDG/6MmMH8C80+xAelSSVFolwQAAAAAAAHVlWI37ErUulaPk+hgeYnCUJuElSUXRrrQHAAAAAAAAAAAAAAAAABa2Oz4bM7r4zdF2ICmAAAAAAAAAg7zZ8GX41wuJP0rRgYAAAAAAAAAAAAAAAAAD0m2R8ODaXU33tsDSAAAAAAAAAlb9HyWZcnJd9PcBHAAAAAAAAAAAAAAAAAPS7e64Vn+KA0AAAAAAAAAJm+v8Ftf3ewCKAAAAAAAAAAAAAAAAAX9muqeGo9NttP06+0DcAAAAAAAAAjb7dTu2ra+VOT9P8AQCWAAAAAAAAAAAAAAAAAUNmyPt5Ltv4bui/kuAF0AAAAAAADiUlGLlJ0SVW+oDzOXfd/Ind6JPRdS0QHSAAAAAAAAAAAAAAAAAE2nVaNcGB6Lbs6OTao9LsF51z60BrAAAAAABJ3jOVHjW3r/sa9QEgAAAAAAAAAAAAAAAAAAAPu1duWriuW34ZR4MC9hbnZyEoy8l36XwfYBsAAADaSq9EuLAlZ+7xSdrGdW9Hc5dgEdtt1erfFgAAAAAAAAAAAAAAAAADVjbblX6NR8MH80tEBRs7HYivyzlN8lovaBPzduvY0m6eK10TXtAyAarO55lpJK54orolr+4GqO/Xaea1FvqbXvA+Z77kNeW3GPbV+4DJfzcm/pcm3H6Vou5AdAFLC2ed2Pjv1txa8sV8T6wOL+yZEKu1JXFy4MDBOE4ScZxcZLinoB8gAAAAAAAAAAAB242LeyJ+C3GvN9C7QLmJtePYpKS+5c+p8F2IDYAANJqj1T4oCfk7Nj3G5Wn9qXJax7gJ93Z82D8sVNc4v30A6Xg5i42Z+iLfqARwcyT0sz9MWvWBps7LlTf5Grce9/oBTxdtxseklHxT+uWr9AGoAB138ezfj4bsFJdD6V2MCPm7RdtJzs1uW1xXzL3gTgAAAAAAAAADRhYc8q74I6RWs5ckB6GxYtWLat21SK731sDsAAAAAAAAAAAAAAAASt021NO/YjrxuQXT1oCOAAAAAAABzGLlJRSq26JAelwsWONYjbXxcZvmwO8AAAAAAAAAAAAAAAAAAef3TEWPkVivx3NY9T6UBiAAAAAABo2+VmGXblddIJ8eivRUD0oAAAAAAAAAAAAAAAAAAAYt4tKeFKVNYNSXfRgefAAAAAAAAr7VuSSWPedKaW5v1MCsAAAAAAAAAAAAAAAAAAIe6bj96Ts2n+JPzSXzP3ATgAAAAAAAAFbbt1UUrOQ9FpC4/UwK6aaqtU+DAAAAAAAAAAAAAAA4lKMIuUmoxWrb4ARNx3R3q2rLpa4Sl0y/YCcAAAAAAAAAAANmFud7G8r89r6X0dgFvGzLGRGtuWvTF6NAdwAAAAAAAAAAAy5W442PVN+K59EePp5ARMvOv5MvO6QXCC4AZwAAAAAAAAAAAAAcxlKLUotprg1owN+PvORborq+7Hnwl3gUbO74VzRydt8pKn68ANcJwmqwkpLmnUDkAAAAfNy9atqtyagut0AxXt5xIV8Fbj6lRd7Am5G65V6qUvtwfyx94GMAAAAAAAAAAAAAAAAAAAOU2nVOj5gdsc3LiqRvTpyqwOxbnnrhdfpSfrQB7pnv/AGvuS9gHXPMy5/Fem1yq0v0A6W29XqwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAf//Z";
  const _sfc_main$1s = {
    name: "u-avatar",
    mixins: [mpMixin, mixin, props$y],
    data() {
      return {
        // 如果配置randomBgColor参数为true，在图标或者文字的模式下，会随机从中取出一个颜色值当做背景色
        colors: [
          "#ffb34b",
          "#f2bba9",
          "#f7a196",
          "#f18080",
          "#88a867",
          "#bfbf39",
          "#89c152",
          "#94d554",
          "#f19ec2",
          "#afaae4",
          "#e1b0df",
          "#c38cc1",
          "#72dcdc",
          "#9acdcb",
          "#77b1cc",
          "#448aca",
          "#86cefa",
          "#98d1ee",
          "#73d1f1",
          "#80a7dc"
        ],
        avatarUrl: this.src,
        allowMp: false
      };
    },
    watch: {
      // 监听头像src的变化，赋值给内部的avatarUrl变量，因为图片加载失败时，需要修改图片的src为默认值
      // 而组件内部不能直接修改props的值，所以需要一个中间变量
      src: {
        immediate: true,
        handler(newVal) {
          this.avatarUrl = newVal;
          if (!newVal) {
            this.errorHandler();
          }
        }
      }
    },
    computed: {
      imageStyle() {
        const style = {};
        return style;
      }
    },
    created() {
      this.init();
    },
    emits: ["click"],
    methods: {
      addStyle,
      addUnit,
      random,
      init() {
      },
      // 判断传入的name属性，是否图片路径，只要带有"/"均认为是图片形式
      isImg() {
        return this.src.indexOf("/") !== -1;
      },
      // 图片加载时失败时触发
      errorHandler() {
        this.avatarUrl = this.defaultUrl || base64Avatar;
      },
      clickHandler() {
        this.$emit("click", this.name);
      }
    }
  };
  function _sfc_render$1r(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    const _component_up_text = resolveEasycom(vue.resolveDynamicComponent("up-text"), __easycom_1$9);
    return vue.openBlock(), vue.createElementBlock(
      "view",
      {
        class: vue.normalizeClass(["u-avatar", [`u-avatar--${_ctx.shape}`]]),
        style: vue.normalizeStyle([{
          backgroundColor: _ctx.text || _ctx.icon ? _ctx.randomBgColor ? $data.colors[_ctx.colorIndex !== "" ? _ctx.colorIndex : $options.random(0, 19)] : _ctx.bgColor : "transparent",
          width: $options.addUnit(_ctx.size),
          height: $options.addUnit(_ctx.size)
        }, $options.addStyle(_ctx.customStyle)]),
        onClick: _cache[1] || (_cache[1] = (...args) => $options.clickHandler && $options.clickHandler(...args))
      },
      [
        vue.renderSlot(_ctx.$slots, "default", {}, () => [
          _ctx.mpAvatar && $data.allowMp ? (vue.openBlock(), vue.createElementBlock(
            vue.Fragment,
            { key: 0 },
            [],
            64
            /* STABLE_FRAGMENT */
          )) : _ctx.icon ? (vue.openBlock(), vue.createBlock(_component_u_icon, {
            key: 1,
            name: _ctx.icon,
            size: _ctx.fontSize,
            color: _ctx.color
          }, null, 8, ["name", "size", "color"])) : _ctx.text ? (vue.openBlock(), vue.createBlock(_component_up_text, {
            key: 2,
            text: _ctx.text,
            size: _ctx.fontSize,
            color: _ctx.color,
            align: "center",
            customStyle: "justify-content: center"
          }, null, 8, ["text", "size", "color"])) : (vue.openBlock(), vue.createElementBlock("image", {
            key: 3,
            class: vue.normalizeClass(["u-avatar__image", [`u-avatar__image--${_ctx.shape}`]]),
            src: $data.avatarUrl || _ctx.defaultUrl,
            mode: _ctx.mode,
            onError: _cache[0] || (_cache[0] = (...args) => $options.errorHandler && $options.errorHandler(...args)),
            style: vue.normalizeStyle([{
              width: $options.addUnit(_ctx.size),
              height: $options.addUnit(_ctx.size)
            }])
          }, null, 46, ["src", "mode"]))
        ], true)
      ],
      6
      /* CLASS, STYLE */
    );
  }
  const __easycom_0$8 = /* @__PURE__ */ _export_sfc(_sfc_main$1s, [["render", _sfc_render$1r], ["__scopeId", "data-v-34d954f9"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-avatar/u-avatar.vue"]]);
  const props$x = defineMixin({
    props: {
      // 内置图标名称，或图片路径，建议绝对路径
      icon: {
        type: String,
        default: () => props$C.empty.icon
      },
      // 提示文字
      text: {
        type: String,
        default: () => props$C.empty.text
      },
      // 文字颜色
      textColor: {
        type: String,
        default: () => props$C.empty.textColor
      },
      // 文字大小
      textSize: {
        type: [String, Number],
        default: () => props$C.empty.textSize
      },
      // 图标的颜色
      iconColor: {
        type: String,
        default: () => props$C.empty.iconColor
      },
      // 图标的大小
      iconSize: {
        type: [String, Number],
        default: () => props$C.empty.iconSize
      },
      // 选择预置的图标类型
      mode: {
        type: String,
        default: () => props$C.empty.mode
      },
      //  图标宽度，单位px
      width: {
        type: [String, Number],
        default: () => props$C.empty.width
      },
      // 图标高度，单位px
      height: {
        type: [String, Number],
        default: () => props$C.empty.height
      },
      // 是否显示组件
      show: {
        type: Boolean,
        default: () => props$C.empty.show
      },
      // 组件距离上一个元素之间的距离，默认px单位
      marginTop: {
        type: [String, Number],
        default: () => props$C.empty.marginTop
      }
    }
  });
  const _sfc_main$1r = {
    name: "u-empty",
    mixins: [mpMixin, mixin, props$x],
    data() {
      return {
        icons: {
          car: "购物车为空",
          page: "页面不存在",
          search: "没有搜索结果",
          address: "没有收货地址",
          wifi: "没有WiFi",
          order: "订单为空",
          coupon: "没有优惠券",
          favor: "暂无收藏",
          permission: "无权限",
          history: "无历史记录",
          news: "无新闻列表",
          message: "消息列表为空",
          list: "列表为空",
          data: "数据为空",
          comment: "暂无评论"
        }
      };
    },
    computed: {
      // 组件样式
      emptyStyle() {
        const style = {};
        style.marginTop = addUnit(this.marginTop);
        return deepMerge$2(addStyle(this.customStyle), style);
      },
      // 文本样式
      textStyle() {
        const style = {};
        style.color = this.textColor;
        style.fontSize = addUnit(this.textSize);
        return style;
      },
      // 判断icon是否图片路径
      isSrc() {
        return this.icon.indexOf("/") >= 0;
      }
    },
    methods: {
      addUnit
    }
  };
  function _sfc_render$1q(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    return _ctx.show ? (vue.openBlock(), vue.createElementBlock(
      "view",
      {
        key: 0,
        class: "u-empty",
        style: vue.normalizeStyle([$options.emptyStyle])
      },
      [
        !$options.isSrc ? (vue.openBlock(), vue.createBlock(_component_u_icon, {
          key: 0,
          name: _ctx.mode === "message" ? "chat" : `empty-${_ctx.mode}`,
          size: _ctx.iconSize,
          color: _ctx.iconColor,
          "margin-top": "14"
        }, null, 8, ["name", "size", "color"])) : (vue.openBlock(), vue.createElementBlock("image", {
          key: 1,
          style: vue.normalizeStyle({
            width: $options.addUnit(_ctx.width),
            height: $options.addUnit(_ctx.height)
          }),
          src: _ctx.icon,
          mode: "widthFix"
        }, null, 12, ["src"])),
        vue.createElementVNode(
          "text",
          {
            class: "u-empty__text",
            style: vue.normalizeStyle([$options.textStyle])
          },
          vue.toDisplayString(_ctx.text ? _ctx.text : $data.icons[_ctx.mode]),
          5
          /* TEXT, STYLE */
        ),
        _ctx.$slots.default || _ctx.$slots.$default ? (vue.openBlock(), vue.createElementBlock("view", {
          key: 2,
          class: "u-empty__wrap"
        }, [
          vue.renderSlot(_ctx.$slots, "default", {}, void 0, true)
        ])) : vue.createCommentVNode("v-if", true)
      ],
      4
      /* STYLE */
    )) : vue.createCommentVNode("v-if", true);
  }
  const __easycom_2$4 = /* @__PURE__ */ _export_sfc(_sfc_main$1r, [["render", _sfc_render$1q], ["__scopeId", "data-v-8dd5928e"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-empty/u-empty.vue"]]);
  var commonjsGlobal = typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : typeof self !== "undefined" ? self : {};
  function getDefaultExportFromCjs(x) {
    return x && x.__esModule && Object.prototype.hasOwnProperty.call(x, "default") ? x["default"] : x;
  }
  var dayjs_min = { exports: {} };
  (function(module, exports) {
    !function(t, e) {
      module.exports = e();
    }(commonjsGlobal, function() {
      var t = 1e3, e = 6e4, n = 36e5, r = "millisecond", i = "second", s = "minute", u = "hour", a = "day", o = "week", c = "month", f = "quarter", h = "year", d = "date", l = "Invalid Date", $ = /^(\d{4})[-/]?(\d{1,2})?[-/]?(\d{0,2})[Tt\s]*(\d{1,2})?:?(\d{1,2})?:?(\d{1,2})?[.:]?(\d+)?$/, y = /\[([^\]]+)]|Y{1,4}|M{1,4}|D{1,2}|d{1,4}|H{1,2}|h{1,2}|a|A|m{1,2}|s{1,2}|Z{1,2}|SSS/g, M2 = { name: "en", weekdays: "Sunday_Monday_Tuesday_Wednesday_Thursday_Friday_Saturday".split("_"), months: "January_February_March_April_May_June_July_August_September_October_November_December".split("_"), ordinal: function(t2) {
        var e2 = ["th", "st", "nd", "rd"], n2 = t2 % 100;
        return "[" + t2 + (e2[(n2 - 20) % 10] || e2[n2] || e2[0]) + "]";
      } }, m = function(t2, e2, n2) {
        var r2 = String(t2);
        return !r2 || r2.length >= e2 ? t2 : "" + Array(e2 + 1 - r2.length).join(n2) + t2;
      }, v = { s: m, z: function(t2) {
        var e2 = -t2.utcOffset(), n2 = Math.abs(e2), r2 = Math.floor(n2 / 60), i2 = n2 % 60;
        return (e2 <= 0 ? "+" : "-") + m(r2, 2, "0") + ":" + m(i2, 2, "0");
      }, m: function t2(e2, n2) {
        if (e2.date() < n2.date())
          return -t2(n2, e2);
        var r2 = 12 * (n2.year() - e2.year()) + (n2.month() - e2.month()), i2 = e2.clone().add(r2, c), s2 = n2 - i2 < 0, u2 = e2.clone().add(r2 + (s2 ? -1 : 1), c);
        return +(-(r2 + (n2 - i2) / (s2 ? i2 - u2 : u2 - i2)) || 0);
      }, a: function(t2) {
        return t2 < 0 ? Math.ceil(t2) || 0 : Math.floor(t2);
      }, p: function(t2) {
        return { M: c, y: h, w: o, d: a, D: d, h: u, m: s, s: i, ms: r, Q: f }[t2] || String(t2 || "").toLowerCase().replace(/s$/, "");
      }, u: function(t2) {
        return void 0 === t2;
      } }, g = "en", D2 = {};
      D2[g] = M2;
      var p = "$isDayjsObject", S2 = function(t2) {
        return t2 instanceof _ || !(!t2 || !t2[p]);
      }, w = function t2(e2, n2, r2) {
        var i2;
        if (!e2)
          return g;
        if ("string" == typeof e2) {
          var s2 = e2.toLowerCase();
          D2[s2] && (i2 = s2), n2 && (D2[s2] = n2, i2 = s2);
          var u2 = e2.split("-");
          if (!i2 && u2.length > 1)
            return t2(u2[0]);
        } else {
          var a2 = e2.name;
          D2[a2] = e2, i2 = a2;
        }
        return !r2 && i2 && (g = i2), i2 || !r2 && g;
      }, O = function(t2, e2) {
        if (S2(t2))
          return t2.clone();
        var n2 = "object" == typeof e2 ? e2 : {};
        return n2.date = t2, n2.args = arguments, new _(n2);
      }, b = v;
      b.l = w, b.i = S2, b.w = function(t2, e2) {
        return O(t2, { locale: e2.$L, utc: e2.$u, x: e2.$x, $offset: e2.$offset });
      };
      var _ = function() {
        function M3(t2) {
          this.$L = w(t2.locale, null, true), this.parse(t2), this.$x = this.$x || t2.x || {}, this[p] = true;
        }
        var m2 = M3.prototype;
        return m2.parse = function(t2) {
          this.$d = function(t3) {
            var e2 = t3.date, n2 = t3.utc;
            if (null === e2)
              return /* @__PURE__ */ new Date(NaN);
            if (b.u(e2))
              return /* @__PURE__ */ new Date();
            if (e2 instanceof Date)
              return new Date(e2);
            if ("string" == typeof e2 && !/Z$/i.test(e2)) {
              var r2 = e2.match($);
              if (r2) {
                var i2 = r2[2] - 1 || 0, s2 = (r2[7] || "0").substring(0, 3);
                return n2 ? new Date(Date.UTC(r2[1], i2, r2[3] || 1, r2[4] || 0, r2[5] || 0, r2[6] || 0, s2)) : new Date(r2[1], i2, r2[3] || 1, r2[4] || 0, r2[5] || 0, r2[6] || 0, s2);
              }
            }
            return new Date(e2);
          }(t2), this.init();
        }, m2.init = function() {
          var t2 = this.$d;
          this.$y = t2.getFullYear(), this.$M = t2.getMonth(), this.$D = t2.getDate(), this.$W = t2.getDay(), this.$H = t2.getHours(), this.$m = t2.getMinutes(), this.$s = t2.getSeconds(), this.$ms = t2.getMilliseconds();
        }, m2.$utils = function() {
          return b;
        }, m2.isValid = function() {
          return !(this.$d.toString() === l);
        }, m2.isSame = function(t2, e2) {
          var n2 = O(t2);
          return this.startOf(e2) <= n2 && n2 <= this.endOf(e2);
        }, m2.isAfter = function(t2, e2) {
          return O(t2) < this.startOf(e2);
        }, m2.isBefore = function(t2, e2) {
          return this.endOf(e2) < O(t2);
        }, m2.$g = function(t2, e2, n2) {
          return b.u(t2) ? this[e2] : this.set(n2, t2);
        }, m2.unix = function() {
          return Math.floor(this.valueOf() / 1e3);
        }, m2.valueOf = function() {
          return this.$d.getTime();
        }, m2.startOf = function(t2, e2) {
          var n2 = this, r2 = !!b.u(e2) || e2, f2 = b.p(t2), l2 = function(t3, e3) {
            var i2 = b.w(n2.$u ? Date.UTC(n2.$y, e3, t3) : new Date(n2.$y, e3, t3), n2);
            return r2 ? i2 : i2.endOf(a);
          }, $2 = function(t3, e3) {
            return b.w(n2.toDate()[t3].apply(n2.toDate("s"), (r2 ? [0, 0, 0, 0] : [23, 59, 59, 999]).slice(e3)), n2);
          }, y2 = this.$W, M4 = this.$M, m3 = this.$D, v2 = "set" + (this.$u ? "UTC" : "");
          switch (f2) {
            case h:
              return r2 ? l2(1, 0) : l2(31, 11);
            case c:
              return r2 ? l2(1, M4) : l2(0, M4 + 1);
            case o:
              var g2 = this.$locale().weekStart || 0, D3 = (y2 < g2 ? y2 + 7 : y2) - g2;
              return l2(r2 ? m3 - D3 : m3 + (6 - D3), M4);
            case a:
            case d:
              return $2(v2 + "Hours", 0);
            case u:
              return $2(v2 + "Minutes", 1);
            case s:
              return $2(v2 + "Seconds", 2);
            case i:
              return $2(v2 + "Milliseconds", 3);
            default:
              return this.clone();
          }
        }, m2.endOf = function(t2) {
          return this.startOf(t2, false);
        }, m2.$set = function(t2, e2) {
          var n2, o2 = b.p(t2), f2 = "set" + (this.$u ? "UTC" : ""), l2 = (n2 = {}, n2[a] = f2 + "Date", n2[d] = f2 + "Date", n2[c] = f2 + "Month", n2[h] = f2 + "FullYear", n2[u] = f2 + "Hours", n2[s] = f2 + "Minutes", n2[i] = f2 + "Seconds", n2[r] = f2 + "Milliseconds", n2)[o2], $2 = o2 === a ? this.$D + (e2 - this.$W) : e2;
          if (o2 === c || o2 === h) {
            var y2 = this.clone().set(d, 1);
            y2.$d[l2]($2), y2.init(), this.$d = y2.set(d, Math.min(this.$D, y2.daysInMonth())).$d;
          } else
            l2 && this.$d[l2]($2);
          return this.init(), this;
        }, m2.set = function(t2, e2) {
          return this.clone().$set(t2, e2);
        }, m2.get = function(t2) {
          return this[b.p(t2)]();
        }, m2.add = function(r2, f2) {
          var d2, l2 = this;
          r2 = Number(r2);
          var $2 = b.p(f2), y2 = function(t2) {
            var e2 = O(l2);
            return b.w(e2.date(e2.date() + Math.round(t2 * r2)), l2);
          };
          if ($2 === c)
            return this.set(c, this.$M + r2);
          if ($2 === h)
            return this.set(h, this.$y + r2);
          if ($2 === a)
            return y2(1);
          if ($2 === o)
            return y2(7);
          var M4 = (d2 = {}, d2[s] = e, d2[u] = n, d2[i] = t, d2)[$2] || 1, m3 = this.$d.getTime() + r2 * M4;
          return b.w(m3, this);
        }, m2.subtract = function(t2, e2) {
          return this.add(-1 * t2, e2);
        }, m2.format = function(t2) {
          var e2 = this, n2 = this.$locale();
          if (!this.isValid())
            return n2.invalidDate || l;
          var r2 = t2 || "YYYY-MM-DDTHH:mm:ssZ", i2 = b.z(this), s2 = this.$H, u2 = this.$m, a2 = this.$M, o2 = n2.weekdays, c2 = n2.months, f2 = n2.meridiem, h2 = function(t3, n3, i3, s3) {
            return t3 && (t3[n3] || t3(e2, r2)) || i3[n3].slice(0, s3);
          }, d2 = function(t3) {
            return b.s(s2 % 12 || 12, t3, "0");
          }, $2 = f2 || function(t3, e3, n3) {
            var r3 = t3 < 12 ? "AM" : "PM";
            return n3 ? r3.toLowerCase() : r3;
          };
          return r2.replace(y, function(t3, r3) {
            return r3 || function(t4) {
              switch (t4) {
                case "YY":
                  return String(e2.$y).slice(-2);
                case "YYYY":
                  return b.s(e2.$y, 4, "0");
                case "M":
                  return a2 + 1;
                case "MM":
                  return b.s(a2 + 1, 2, "0");
                case "MMM":
                  return h2(n2.monthsShort, a2, c2, 3);
                case "MMMM":
                  return h2(c2, a2);
                case "D":
                  return e2.$D;
                case "DD":
                  return b.s(e2.$D, 2, "0");
                case "d":
                  return String(e2.$W);
                case "dd":
                  return h2(n2.weekdaysMin, e2.$W, o2, 2);
                case "ddd":
                  return h2(n2.weekdaysShort, e2.$W, o2, 3);
                case "dddd":
                  return o2[e2.$W];
                case "H":
                  return String(s2);
                case "HH":
                  return b.s(s2, 2, "0");
                case "h":
                  return d2(1);
                case "hh":
                  return d2(2);
                case "a":
                  return $2(s2, u2, true);
                case "A":
                  return $2(s2, u2, false);
                case "m":
                  return String(u2);
                case "mm":
                  return b.s(u2, 2, "0");
                case "s":
                  return String(e2.$s);
                case "ss":
                  return b.s(e2.$s, 2, "0");
                case "SSS":
                  return b.s(e2.$ms, 3, "0");
                case "Z":
                  return i2;
              }
              return null;
            }(t3) || i2.replace(":", "");
          });
        }, m2.utcOffset = function() {
          return 15 * -Math.round(this.$d.getTimezoneOffset() / 15);
        }, m2.diff = function(r2, d2, l2) {
          var $2, y2 = this, M4 = b.p(d2), m3 = O(r2), v2 = (m3.utcOffset() - this.utcOffset()) * e, g2 = this - m3, D3 = function() {
            return b.m(y2, m3);
          };
          switch (M4) {
            case h:
              $2 = D3() / 12;
              break;
            case c:
              $2 = D3();
              break;
            case f:
              $2 = D3() / 3;
              break;
            case o:
              $2 = (g2 - v2) / 6048e5;
              break;
            case a:
              $2 = (g2 - v2) / 864e5;
              break;
            case u:
              $2 = g2 / n;
              break;
            case s:
              $2 = g2 / e;
              break;
            case i:
              $2 = g2 / t;
              break;
            default:
              $2 = g2;
          }
          return l2 ? $2 : b.a($2);
        }, m2.daysInMonth = function() {
          return this.endOf(c).$D;
        }, m2.$locale = function() {
          return D2[this.$L];
        }, m2.locale = function(t2, e2) {
          if (!t2)
            return this.$L;
          var n2 = this.clone(), r2 = w(t2, e2, true);
          return r2 && (n2.$L = r2), n2;
        }, m2.clone = function() {
          return b.w(this.$d, this);
        }, m2.toDate = function() {
          return new Date(this.valueOf());
        }, m2.toJSON = function() {
          return this.isValid() ? this.toISOString() : null;
        }, m2.toISOString = function() {
          return this.$d.toISOString();
        }, m2.toString = function() {
          return this.$d.toUTCString();
        }, M3;
      }(), k = _.prototype;
      return O.prototype = k, [["$ms", r], ["$s", i], ["$m", s], ["$H", u], ["$W", a], ["$M", c], ["$y", h], ["$D", d]].forEach(function(t2) {
        k[t2[1]] = function(e2) {
          return this.$g(e2, t2[0], t2[1]);
        };
      }), O.extend = function(t2, e2) {
        return t2.$i || (t2(e2, _, O), t2.$i = true), O;
      }, O.locale = w, O.isDayjs = S2, O.unix = function(t2) {
        return O(1e3 * t2);
      }, O.en = D2[g], O.Ls = D2, O.p = {}, O;
    });
  })(dayjs_min);
  var dayjs_minExports = dayjs_min.exports;
  const dayjs$1 = /* @__PURE__ */ getDefaultExportFromCjs(dayjs_minExports);
  const moment = (time, type2 = 1) => {
    let format2;
    if (type2 === 1)
      format2 = "YYYY-MM-DD HH:mm:ss";
    else if (type2 === 2)
      format2 = "YYYY-MM-DD";
    else if (type2 === 3)
      format2 = "HH:mm:ss";
    else if (type2 === 4)
      format2 = "HH:mm";
    else if (type2 === 5)
      format2 = "YYYY-MM-DD HH";
    else if (type2 === 6)
      format2 = "MM月DD日";
    else if (type2 === 7)
      format2 = "YYYY-MM-DD HH:mm";
    else
      format2 = type2;
    const result = dayjs$1(time).format(format2);
    return result !== "Invalid date" ? result : "--";
  };
  const getDayOfWeek = (time) => {
    const dayOfWeek = ["日", "一", "二", "三", "四", "五", "六"];
    let dayIndex = dayjs$1(time).day();
    return `星期${dayOfWeek[dayIndex]}`;
  };
  const getTimestamp = (time, type2 = 1) => {
    if (type2 === 1)
      return dayjs$1(time).startOf("day").valueOf();
  };
  const props$w = defineMixin({
    props: {
      // 是否显示圆点
      isDot: {
        type: Boolean,
        default: () => props$C.badge.isDot
      },
      // 显示的内容
      value: {
        type: [Number, String],
        default: () => props$C.badge.value
      },
      // 显示的内容
      modelValue: {
        type: [Number, String],
        default: () => props$C.badge.modelValue
      },
      // 是否显示
      show: {
        type: Boolean,
        default: () => props$C.badge.show
      },
      // 最大值，超过最大值会显示 '{max}+'
      max: {
        type: [Number, String],
        default: () => props$C.badge.max
      },
      // 主题类型，error|warning|success|primary
      type: {
        type: String,
        default: () => props$C.badge.type
      },
      // 当数值为 0 时，是否展示 Badge
      showZero: {
        type: Boolean,
        default: () => props$C.badge.showZero
      },
      // 背景颜色，优先级比type高，如设置，type参数会失效
      bgColor: {
        type: [String, null],
        default: () => props$C.badge.bgColor
      },
      // 字体颜色
      color: {
        type: [String, null],
        default: () => props$C.badge.color
      },
      // 徽标形状，circle-四角均为圆角，horn-左下角为直角
      shape: {
        type: String,
        default: () => props$C.badge.shape
      },
      // 设置数字的显示方式，overflow|ellipsis|limit
      // overflow会根据max字段判断，超出显示`${max}+`
      // ellipsis会根据max判断，超出显示`${max}...`
      // limit会依据1000作为判断条件，超出1000，显示`${value/1000}K`，比如2.2k、3.34w，最多保留2位小数
      numberType: {
        type: String,
        default: () => props$C.badge.numberType
      },
      // 设置badge的位置偏移，格式为 [x, y]，也即设置的为top和right的值，absolute为true时有效
      offset: {
        type: Array,
        default: () => props$C.badge.offset
      },
      // 是否反转背景和字体颜色
      inverted: {
        type: Boolean,
        default: () => props$C.badge.inverted
      },
      // 是否绝对定位
      absolute: {
        type: Boolean,
        default: () => props$C.badge.absolute
      }
    }
  });
  const _sfc_main$1q = {
    name: "u-badge",
    mixins: [mpMixin, props$w, mixin],
    computed: {
      // 是否将badge中心与父组件右上角重合
      boxStyle() {
        let style = {};
        return style;
      },
      // 整个组件的样式
      badgeStyle() {
        const style = {};
        if (this.color) {
          style.color = this.color;
        }
        if (this.bgColor && !this.inverted) {
          style.backgroundColor = this.bgColor;
        }
        if (this.absolute) {
          style.position = "absolute";
          if (this.offset.length) {
            const top = this.offset[0];
            const right = this.offset[1] || top;
            style.top = addUnit(top);
            style.right = addUnit(right);
          }
        }
        return style;
      },
      showValue() {
        switch (this.numberType) {
          case "overflow":
            return Number(this.value) > Number(this.max) ? this.max + "+" : this.value;
          case "ellipsis":
            return Number(this.value) > Number(this.max) ? "..." : this.value;
          case "limit":
            return Number(this.value) > 999 ? Number(this.value) >= 9999 ? Math.floor(this.value / 1e4 * 100) / 100 + "w" : Math.floor(this.value / 1e3 * 100) / 100 + "k" : this.value;
          default:
            return Number(this.value);
        }
      }
    },
    methods: {
      addStyle
    }
  };
  function _sfc_render$1p(_ctx, _cache, $props, $setup, $data, $options) {
    return _ctx.show && ((Number(_ctx.value) === 0 ? _ctx.showZero : true) || _ctx.isDot) ? (vue.openBlock(), vue.createElementBlock(
      "text",
      {
        key: 0,
        class: vue.normalizeClass([[_ctx.isDot ? "u-badge--dot" : "u-badge--not-dot", _ctx.inverted && "u-badge--inverted", _ctx.shape === "horn" && "u-badge--horn", `u-badge--${_ctx.type}${_ctx.inverted ? "--inverted" : ""}`], "u-badge"]),
        style: vue.normalizeStyle([$options.addStyle(_ctx.customStyle), $options.badgeStyle])
      },
      vue.toDisplayString(_ctx.isDot ? "" : $options.showValue),
      7
      /* TEXT, CLASS, STYLE */
    )) : vue.createCommentVNode("v-if", true);
  }
  const __easycom_1$8 = /* @__PURE__ */ _export_sfc(_sfc_main$1q, [["render", _sfc_render$1p], ["__scopeId", "data-v-06cca9b7"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-badge/u-badge.vue"]]);
  const props$v = defineMixin({
    props: {
      // item标签的名称，作为与u-tabbar的value参数匹配的标识符
      name: {
        type: [String, Number, null],
        default: () => props$C.tabbarItem.name
      },
      // uView内置图标或者绝对路径的图片
      icon: {
        icon: String,
        default: () => props$C.tabbarItem.icon
      },
      // 右上角的角标提示信息
      badge: {
        type: [String, Number, null],
        default: () => props$C.tabbarItem.badge
      },
      // 是否显示圆点，将会覆盖badge参数
      dot: {
        type: Boolean,
        default: () => props$C.tabbarItem.dot
      },
      // 描述文本
      text: {
        type: String,
        default: () => props$C.tabbarItem.text
      },
      // 控制徽标的位置，对象或者字符串形式，可以设置top和right属性
      badgeStyle: {
        type: [Object, String],
        default: () => props$C.tabbarItem.badgeStyle
      }
    }
  });
  const _sfc_main$1p = {
    name: "u-tabbar-item",
    mixins: [mpMixin, mixin, props$v],
    data() {
      return {
        isActive: false,
        // 是否处于激活状态
        parentData: {
          value: null,
          activeColor: "",
          inactiveColor: ""
        }
      };
    },
    //  微信小程序中 options 选项
    options: {
      virtualHost: true
      //将自定义节点设置成虚拟的，更加接近Vue组件的表现。我们不希望自定义组件的这个节点本身可以设置样式、响应 flex 布局等
    },
    created() {
      this.init();
    },
    emits: ["click", "change"],
    methods: {
      addStyle,
      init() {
        this.updateParentData();
        if (!this.parent) {
          error("u-tabbar-item必须搭配u-tabbar组件使用");
        }
        const index2 = this.parent.children.indexOf(this);
        this.isActive = (this.name || index2) === this.parentData.value;
      },
      updateParentData() {
        this.getParentData("u-tabbar");
      },
      // 此方法将会被父组件u-tabbar调用
      updateFromParent() {
        this.init();
      },
      clickHandler() {
        this.$nextTick(() => {
          const index2 = this.parent.children.indexOf(this);
          const name = this.name || index2;
          if (name !== this.parent.value) {
            this.parent.$emit("change", name);
          }
          this.$emit("click", name);
        });
      }
    }
  };
  function _sfc_render$1o(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    const _component_u_badge = resolveEasycom(vue.resolveDynamicComponent("u-badge"), __easycom_1$8);
    return vue.openBlock(), vue.createElementBlock(
      "view",
      {
        class: "u-tabbar-item",
        style: vue.normalizeStyle([$options.addStyle(_ctx.customStyle)]),
        onClick: _cache[0] || (_cache[0] = (...args) => $options.clickHandler && $options.clickHandler(...args))
      },
      [
        vue.createElementVNode("view", { class: "u-tabbar-item__icon" }, [
          _ctx.icon ? (vue.openBlock(), vue.createBlock(_component_u_icon, {
            key: 0,
            name: _ctx.icon,
            color: $data.isActive ? $data.parentData.activeColor : $data.parentData.inactiveColor,
            size: 20
          }, null, 8, ["name", "color"])) : (vue.openBlock(), vue.createElementBlock(
            vue.Fragment,
            { key: 1 },
            [
              $data.isActive ? vue.renderSlot(_ctx.$slots, "active-icon", { key: 0 }, void 0, true) : vue.renderSlot(_ctx.$slots, "inactive-icon", { key: 1 }, void 0, true)
            ],
            64
            /* STABLE_FRAGMENT */
          )),
          vue.createVNode(_component_u_badge, {
            absolute: "",
            offset: [0, _ctx.dot ? "34rpx" : _ctx.badge > 9 ? "14rpx" : "20rpx"],
            customStyle: _ctx.badgeStyle,
            isDot: _ctx.dot,
            value: _ctx.badge || (_ctx.dot ? 1 : null),
            show: _ctx.dot || _ctx.badge > 0
          }, null, 8, ["offset", "customStyle", "isDot", "value", "show"])
        ]),
        vue.renderSlot(_ctx.$slots, "text", {}, () => [
          vue.createElementVNode(
            "text",
            {
              class: "u-tabbar-item__text",
              style: vue.normalizeStyle({
                color: $data.isActive ? $data.parentData.activeColor : $data.parentData.inactiveColor
              })
            },
            vue.toDisplayString(_ctx.text),
            5
            /* TEXT, STYLE */
          )
        ], true)
      ],
      4
      /* STYLE */
    );
  }
  const __easycom_8 = /* @__PURE__ */ _export_sfc(_sfc_main$1p, [["render", _sfc_render$1o], ["__scopeId", "data-v-e01cdc2c"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-tabbar-item/u-tabbar-item.vue"]]);
  const props$u = defineMixin({
    props: {}
  });
  const _sfc_main$1o = {
    name: "u-safe-bottom",
    mixins: [mpMixin, mixin, props$u],
    data() {
      return {
        safeAreaBottomHeight: 0,
        isNvue: false
      };
    },
    computed: {
      style() {
        const style = {};
        return deepMerge$2(style, addStyle(this.customStyle));
      }
    },
    mounted() {
    }
  };
  function _sfc_render$1n(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock(
      "view",
      {
        class: vue.normalizeClass(["u-safe-bottom", [!$data.isNvue && "u-safe-area-inset-bottom"]]),
        style: vue.normalizeStyle([$options.style])
      },
      null,
      6
      /* CLASS, STYLE */
    );
  }
  const __easycom_3$3 = /* @__PURE__ */ _export_sfc(_sfc_main$1o, [["render", _sfc_render$1n], ["__scopeId", "data-v-f3d22cfe"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-safe-bottom/u-safe-bottom.vue"]]);
  const props$t = defineMixin({
    props: {
      // 当前匹配项的name
      value: {
        type: [String, Number, null],
        default: () => props$C.tabbar.value
      },
      // 是否为iPhoneX留出底部安全距离
      safeAreaInsetBottom: {
        type: Boolean,
        default: () => props$C.tabbar.safeAreaInsetBottom
      },
      // 是否显示上方边框
      border: {
        type: Boolean,
        default: () => props$C.tabbar.border
      },
      // 元素层级z-index
      zIndex: {
        type: [String, Number],
        default: () => props$C.tabbar.zIndex
      },
      // 选中标签的颜色
      activeColor: {
        type: String,
        default: () => props$C.tabbar.activeColor
      },
      // 未选中标签的颜色
      inactiveColor: {
        type: String,
        default: () => props$C.tabbar.inactiveColor
      },
      // 是否固定在底部
      fixed: {
        type: Boolean,
        default: () => props$C.tabbar.fixed
      },
      // fixed定位固定在底部时，是否生成一个等高元素防止塌陷
      placeholder: {
        type: Boolean,
        default: () => props$C.tabbar.placeholder
      }
    }
  });
  const _sfc_main$1n = {
    name: "u-tabbar",
    mixins: [mpMixin, mixin, props$t],
    data() {
      return {
        placeholderHeight: 0
      };
    },
    computed: {
      tabbarStyle() {
        const style = {
          zIndex: this.zIndex
        };
        return deepMerge$2(style, addStyle(this.customStyle));
      },
      // 监听多个参数的变化，通过在computed执行对应的操作
      updateChild() {
        return [this.value, this.activeColor, this.inactiveColor];
      },
      updatePlaceholder() {
        return [this.fixed, this.placeholder];
      }
    },
    watch: {
      updateChild() {
        this.updateChildren();
      },
      updatePlaceholder() {
        this.setPlaceholderHeight();
      }
    },
    created() {
      this.children = [];
    },
    mounted() {
      this.setPlaceholderHeight();
    },
    methods: {
      updateChildren() {
        this.children.length && this.children.map((child) => child.updateFromParent());
      },
      // 设置用于防止塌陷元素的高度
      async setPlaceholderHeight() {
        if (!this.fixed || !this.placeholder)
          return;
        await sleep(20);
        this.$uGetRect(".u-tabbar__content").then(({ height = 50 }) => {
          this.placeholderHeight = height;
        });
      }
    }
  };
  function _sfc_render$1m(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_safe_bottom = resolveEasycom(vue.resolveDynamicComponent("u-safe-bottom"), __easycom_3$3);
    return vue.openBlock(), vue.createElementBlock("view", { class: "u-tabbar" }, [
      vue.createElementVNode(
        "view",
        {
          class: vue.normalizeClass(["u-tabbar__content", [_ctx.border && "u-border-top", _ctx.fixed && "u-tabbar--fixed"]]),
          ref: "u-tabbar__content",
          onTouchmove: _cache[0] || (_cache[0] = vue.withModifiers((...args) => _ctx.noop && _ctx.noop(...args), ["stop", "prevent"])),
          style: vue.normalizeStyle([$options.tabbarStyle])
        },
        [
          vue.createElementVNode("view", { class: "u-tabbar__content__item-wrapper" }, [
            vue.renderSlot(_ctx.$slots, "default", {}, void 0, true)
          ]),
          _ctx.safeAreaInsetBottom ? (vue.openBlock(), vue.createBlock(_component_u_safe_bottom, { key: 0 })) : vue.createCommentVNode("v-if", true)
        ],
        38
        /* CLASS, STYLE, NEED_HYDRATION */
      ),
      _ctx.placeholder ? (vue.openBlock(), vue.createElementBlock(
        "view",
        {
          key: 0,
          class: "u-tabbar__placeholder",
          style: vue.normalizeStyle({
            height: $data.placeholderHeight + "px"
          })
        },
        null,
        4
        /* STYLE */
      )) : vue.createCommentVNode("v-if", true)
    ]);
  }
  const __easycom_9 = /* @__PURE__ */ _export_sfc(_sfc_main$1n, [["render", _sfc_render$1m], ["__scopeId", "data-v-b9276d10"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-tabbar/u-tabbar.vue"]]);
  const useGlobalStore = defineStore({
    id: "geeker-global",
    // 修改默认值之后，需清除 localStorage 数据
    state: () => ({
      // 布局模式 (纵向：vertical | 经典：classic | 横向：transverse | 分栏：columns)
      layout: "vertical",
      // 当前tabbar
      selectTab: "0",
      // element 组件大小
      assemblySize: "default",
      // 当前系统语言
      language: null,
      //当前区域名称
      area: null,
      //当前区域id
      areaId: null,
      areaCover: null,
      // 当前页面是否全屏
      maximize: false,
      // 主题颜色
      // primary: DEFAULT_PRIMARY,
      // 侧边栏反转
      asideInverted: false,
      // 头部反转
      headerInverted: false,
      // 折叠菜单
      isCollapse: false,
      // 菜单手风琴
      accordion: true,
      // 页面水印
      watermark: false,
      // 面包屑导航
      breadcrumb: true,
      // 面包屑导航图标
      breadcrumbIcon: true,
      // 标签页
      tabs: true,
      // 标签页图标
      tabsIcon: true,
      // 页脚
      footer: true
    }),
    getters: {},
    actions: {
      // Set GlobalState
      setGlobalState(...args) {
        this.$patch({
          [args[0]]: args[1]
        });
      }
    },
    persist: piniaPersistConfig("geeker-global")
  });
  const navigateToInterceptor = {
    invoke({
      url: url2
    }) {
      setTimeout(() => {
        const globalStore = useGlobalStore();
        if (url2 == "/pages/home/index")
          globalStore.selectTab = "0";
        else if (url2 == "/pages/message/index")
          globalStore.selectTab = "1";
        else if (url2 == "/pages/control/index")
          globalStore.selectTab = "2";
        else if (url2 == "/pages/my/index")
          globalStore.selectTab = "3";
        formatAppLog("log", "at stores/modules/global.js:74", globalStore);
      }, 200);
    }
  };
  uni.addInterceptor("reLaunch", navigateToInterceptor);
  const _sfc_main$1m = {
    __name: "Tabbar",
    setup(__props, { expose: __expose }) {
      __expose();
      const userStore = useUserStore();
      const globalStore = useGlobalStore();
      const changeTab = (item) => {
        const pages2 = getCurrentPages();
        const currentPage = pages2[pages2.length - 1];
        const {
          route: route2
        } = currentPage;
        if (!item.path.includes(route2))
          uni.reLaunch({
            url: item.path
          });
        globalStore.setGlobalState("selectTab", item.name);
      };
      const tabbarList = vue.computed(() => {
        return [
          {
            title: "首页",
            icon: "home",
            name: "0",
            type: "3,5",
            path: "/pages/home/index"
          },
          {
            title: "消息",
            icon: "email",
            name: "1",
            type: "5",
            path: "/pages/message/index"
          },
          {
            title: "管控列表",
            icon: "file-text",
            name: "2",
            type: "3",
            path: "/pages/control/index"
          },
          {
            title: "我的",
            icon: "account",
            name: "3",
            type: "3,5",
            path: "/pages/my/index"
          }
        ].filter((item) => item.type.includes(userStore.userInfo.type));
      });
      const __returned__ = { userStore, globalStore, changeTab, tabbarList, get useGlobalStore() {
        return useGlobalStore;
      }, get useUserStore() {
        return useUserStore;
      }, ref: vue.ref, computed: vue.computed };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$1l(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_tabbar_item = resolveEasycom(vue.resolveDynamicComponent("up-tabbar-item"), __easycom_8);
    const _component_up_tabbar = resolveEasycom(vue.resolveDynamicComponent("up-tabbar"), __easycom_9);
    return vue.openBlock(), vue.createElementBlock("view", { class: "" }, [
      vue.createVNode(_component_up_tabbar, {
        value: $setup.globalStore.selectTab,
        zIndex: "999"
      }, {
        default: vue.withCtx(() => [
          (vue.openBlock(true), vue.createElementBlock(
            vue.Fragment,
            null,
            vue.renderList($setup.tabbarList, (item) => {
              return vue.openBlock(), vue.createBlock(_component_up_tabbar_item, {
                text: item.title,
                icon: item.icon,
                name: item.name,
                onClick: ($event) => $setup.changeTab(item)
              }, null, 8, ["text", "icon", "name", "onClick"]);
            }),
            256
            /* UNKEYED_FRAGMENT */
          ))
        ]),
        _: 1
        /* STABLE */
      }, 8, ["value"])
    ]);
  }
  const Tabbar = /* @__PURE__ */ _export_sfc(_sfc_main$1m, [["render", _sfc_render$1l], ["__file", "C:/Users/25576/Desktop/code/ds-move/components/Tabbar.vue"]]);
  const _sfc_main$1l = {
    __name: "index",
    setup(__props, { expose: __expose }) {
      __expose();
      const userStore = useUserStore();
      const state = vue.reactive({
        videoShow: false,
        info: "",
        currentTime: "",
        currentDate: "",
        codeImg: "",
        timer: "",
        paddingList: [],
        menuList: []
      });
      const fullIcon = (type2) => {
        state.info = uni.getSystemInfoSync();
        return "../../static/icon/" + type2 + ".png";
      };
      const onJump = (path) => {
        uni.navigateTo({
          url: path
        });
      };
      const init = async () => {
        const {
          retCode,
          result
        } = await uni.Request.getUserAppResource();
        if (retCode == "000")
          state.menuList = result;
        let api = {
          3: uni.Request.getChargeOperateVideo,
          5: uni.Request.getNonCustodialOperateVideo
        };
        const res = await api[userStore.userInfo.type]();
        if (res.retCode == "000")
          formatAppLog("log", "at pages/home/index.vue:132", res.result);
        if (userStore.userInfo.type == "5") {
          const res1 = await uni.Request.generateCodeToStream({
            apiFile: 111
          });
          if (res1.retCode == "000") {
            state.codeImg = res1.result.qrCode;
          }
        } else {
          const res1 = await uni.Request.listPendApprovalMessage();
          if (res1.retCode == "000") {
            state.paddingList = res1.result;
          }
        }
      };
      const getInfo = async () => {
        const {
          retCode,
          result
        } = await uni.Request.getUserDetail();
        if (retCode == "000") {
          userStore.setUserInfo("nickName", result.nickName);
          userStore.setUserInfo("avatar", result.avatar);
          userStore.setUserInfo("userPhone", result.userPhone);
          userStore.setUserInfo("idNumber", result.idNumber);
          userStore.setUserInfo("job", result.job ? "检察官" : "民警");
        }
      };
      const getNowTime = () => {
        state.currentTime = moment(void 0, 4);
        state.currentDate = moment(void 0, 6) + " " + getDayOfWeek();
      };
      const getImage = (e) => {
        formatAppLog("log", "at pages/home/index.vue:167", e);
      };
      onShow(() => {
        if (userStore.userInfo.type == "5")
          userStore.saveInterval();
        getNowTime();
        state.timer = setInterval(() => {
          getNowTime();
        }, 6e4);
      });
      onHide(() => {
        clearInterval(state.timer);
      });
      onLoad(async () => {
        init();
        getInfo();
      });
      const __returned__ = { userStore, state, fullIcon, onJump, init, getInfo, getNowTime, getImage, computed: vue.computed, reactive: vue.reactive, get useUserStore() {
        return useUserStore;
      }, get onLoad() {
        return onLoad;
      }, get onShow() {
        return onShow;
      }, get onHide() {
        return onHide;
      }, get moment() {
        return moment;
      }, get getDayOfWeek() {
        return getDayOfWeek;
      }, get getObjectURL() {
        return getObjectURL;
      }, get Tabbar() {
        return Tabbar;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$1k(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_avatar = resolveEasycom(vue.resolveDynamicComponent("up-avatar"), __easycom_0$8);
    const _component_up_icon = resolveEasycom(vue.resolveDynamicComponent("up-icon"), __easycom_1$b);
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    const _component_up_empty = resolveEasycom(vue.resolveDynamicComponent("up-empty"), __easycom_2$4);
    return vue.openBlock(), vue.createElementBlock("view", { class: "flex flex-col" }, [
      vue.createElementVNode("view", { class: "absolute h-[200px] w-full bg-[#00aaff] rounded-b-[24px]" }),
      vue.createElementVNode("view", { class: "p-[16px]" }, [
        vue.createElementVNode("view", { class: "flex items-center m-[10px]" }, [
          vue.createVNode(_component_up_avatar, {
            src: "",
            size: 60
          }),
          vue.createElementVNode("view", { class: "p-[10px] z-10" }, [
            vue.createElementVNode(
              "view",
              { class: "text-white py-[5px]" },
              vue.toDisplayString($setup.userStore.userInfo.name),
              1
              /* TEXT */
            ),
            vue.createElementVNode(
              "view",
              { class: "text-[#eee]" },
              vue.toDisplayString($setup.userStore.userInfo.type == "5" ? "非羁押人员" : $setup.userStore.userInfo.job),
              1
              /* TEXT */
            )
          ])
        ]),
        vue.createElementVNode("view", { class: "bg-[#0055ff] text-white mt-[40px] mx-[10px] p-[10px] rounded-t-[10rpx] flex justify-between z-10 relative" }, [
          vue.createElementVNode(
            "view",
            { class: "" },
            vue.toDisplayString($setup.state.currentTime),
            1
            /* TEXT */
          ),
          vue.createElementVNode(
            "view",
            { class: "" },
            vue.toDisplayString($setup.state.currentDate),
            1
            /* TEXT */
          )
        ]),
        vue.createCommentVNode(" 金刚区 "),
        vue.createElementVNode("view", { class: "bg-white rounded-[16px] p-[15px] border border-[#ccc] border-solid grid grid-cols-4 gap-3 z-10 relative" }, [
          (vue.openBlock(true), vue.createElementBlock(
            vue.Fragment,
            null,
            vue.renderList($setup.state.menuList, (item) => {
              return vue.openBlock(), vue.createElementBlock("view", {
                class: "flex flex-col items-center",
                key: item.name,
                onClick: ($event) => $setup.onJump(item.path)
              }, [
                vue.createVNode(_component_up_icon, {
                  name: $setup.fullIcon(item.icon),
                  size: "32"
                }, null, 8, ["name"]),
                vue.createElementVNode(
                  "view",
                  { class: "text-[13px] my-[6px]" },
                  vue.toDisplayString(item.name),
                  1
                  /* TEXT */
                )
              ], 8, ["onClick"]);
            }),
            128
            /* KEYED_FRAGMENT */
          ))
        ]),
        $setup.userStore.userInfo.type == "5" ? (vue.openBlock(), vue.createElementBlock("view", {
          key: 0,
          class: "mt-[10px] bg-white rounded-[16px] p-[15px] border border-[#ccc] border-solid text-center"
        }, [
          vue.createElementVNode("img", {
            src: $setup.state.codeImg,
            class: "w-[250px] h-[250px]",
            onError: $setup.getImage
          }, null, 40, ["src"])
        ])) : vue.createCommentVNode("v-if", true),
        $setup.userStore.userInfo.type == "3" ? (vue.openBlock(), vue.createElementBlock("view", {
          key: 1,
          class: "my-[20px]"
        }, [
          vue.createElementVNode("text", { class: "ml-[10px]" }, "待办审批"),
          vue.createElementVNode("view", { class: "text-[13px] bg-white rounded-[8px] border border-[#ccc] border-solid my-[10px] p-[10px]" }, [
            $setup.state.paddingList.length ? (vue.openBlock(), vue.createElementBlock("view", {
              key: 0,
              class: ""
            }, [
              (vue.openBlock(true), vue.createElementBlock(
                vue.Fragment,
                null,
                vue.renderList($setup.state.paddingList, (item) => {
                  return vue.openBlock(), vue.createElementBlock("view", {
                    class: "flex justify-between items-center py-[6px]",
                    key: item
                  }, [
                    vue.createElementVNode("view", { class: "flex space-x-2 items-center" }, [
                      vue.createElementVNode("view", { class: "border-[4px] w-0 h-0 rounded-[4px] border-solid border-[#2979ff]" }),
                      vue.createElementVNode(
                        "view",
                        { class: "u-line-1" },
                        vue.toDisplayString(item.content),
                        1
                        /* TEXT */
                      )
                    ]),
                    vue.createVNode(_component_u_icon, { name: "arrow-right" })
                  ]);
                }),
                128
                /* KEYED_FRAGMENT */
              ))
            ])) : (vue.openBlock(), vue.createBlock(_component_up_empty, {
              key: 1,
              mode: "data",
              text: "暂无待办事项"
            }))
          ])
        ])) : vue.createCommentVNode("v-if", true)
      ]),
      vue.createCommentVNode(" 视频 "),
      vue.createElementVNode("view", { class: "fixed right-[10px] bottom-[100px]" }, [
        vue.createVNode(_component_u_icon, {
          name: "question-circle-fill",
          size: "36",
          onClick: _cache[0] || (_cache[0] = ($event) => $setup.state.videoShow = true)
        })
      ]),
      $setup.state.videoShow ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 0,
        class: "overlay",
        onClick: _cache[2] || (_cache[2] = ($event) => $setup.state.videoShow = false)
      }, [
        vue.createElementVNode("view", { class: "relative font-bold" }, [
          vue.createVNode(_component_u_icon, {
            name: "close",
            class: "absolute right-0 top-0 z-20",
            size: "20",
            color: "#fff",
            onClick: _cache[1] || (_cache[1] = ($event) => $setup.state.videoShow = false)
          }),
          vue.createElementVNode("video", { src: "https://prod-streaming-video-msn-com.akamaized.net/a8c412fa-f696-4ff2-9c76-e8ed9cdffe0f/604a87fc-e7bc-463e-8d56-cde7e661d690.mp4" })
        ])
      ])) : vue.createCommentVNode("v-if", true),
      vue.createCommentVNode(" 自定义tabbar "),
      vue.createVNode($setup["Tabbar"], {
        type: $setup.userStore.userInfo.type
      }, null, 8, ["type"])
    ]);
  }
  const PagesHomeIndex = /* @__PURE__ */ _export_sfc(_sfc_main$1l, [["render", _sfc_render$1k], ["__scopeId", "data-v-4978fed5"], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/home/index.vue"]]);
  const props$s = defineMixin({
    props: {
      color: {
        type: String,
        default: () => props$C.line.color
      },
      // 长度，竖向时表现为高度，横向时表现为长度，可以为百分比，带px单位的值等
      length: {
        type: [String, Number],
        default: () => props$C.line.length
      },
      // 线条方向，col-竖向，row-横向
      direction: {
        type: String,
        default: () => props$C.line.direction
      },
      // 是否显示细边框
      hairline: {
        type: Boolean,
        default: () => props$C.line.hairline
      },
      // 线条与上下左右元素的间距，字符串形式，如"30px"、"20px 30px"
      margin: {
        type: [String, Number],
        default: () => props$C.line.margin
      },
      // 是否虚线，true-虚线，false-实线
      dashed: {
        type: Boolean,
        default: () => props$C.line.dashed
      }
    }
  });
  const _sfc_main$1k = {
    name: "u-line",
    mixins: [mpMixin, mixin, props$s],
    computed: {
      lineStyle() {
        const style = {};
        style.margin = this.margin;
        if (this.direction === "row") {
          style.borderBottomWidth = "1px";
          style.borderBottomStyle = this.dashed ? "dashed" : "solid";
          style.width = addUnit(this.length);
          if (this.hairline)
            style.transform = "scaleY(0.5)";
        } else {
          style.borderLeftWidth = "1px";
          style.borderLeftStyle = this.dashed ? "dashed" : "solid";
          style.height = addUnit(this.length);
          if (this.hairline)
            style.transform = "scaleX(0.5)";
        }
        style.borderColor = this.color;
        return deepMerge$2(style, addStyle(this.customStyle));
      }
    }
  };
  function _sfc_render$1j(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock(
      "view",
      {
        class: "u-line",
        style: vue.normalizeStyle([$options.lineStyle])
      },
      null,
      4
      /* STYLE */
    );
  }
  const __easycom_0$7 = /* @__PURE__ */ _export_sfc(_sfc_main$1k, [["render", _sfc_render$1j], ["__scopeId", "data-v-72791e59"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-line/u-line.vue"]]);
  const props$r = defineMixin({
    props: {
      // 标题
      title: {
        type: [String, Number],
        default: () => props$C.cell.title
      },
      // 标题下方的描述信息
      label: {
        type: [String, Number],
        default: () => props$C.cell.label
      },
      // 右侧的内容
      value: {
        type: [String, Number],
        default: () => props$C.cell.value
      },
      // 左侧图标名称，或者图片链接(本地文件建议使用绝对地址)
      icon: {
        type: String,
        default: () => props$C.cell.icon
      },
      // 是否禁用cell
      disabled: {
        type: Boolean,
        default: () => props$C.cell.disabled
      },
      // 是否显示下边框
      border: {
        type: Boolean,
        default: () => props$C.cell.border
      },
      // 内容是否垂直居中(主要是针对右侧的value部分)
      center: {
        type: Boolean,
        default: () => props$C.cell.center
      },
      // 点击后跳转的URL地址
      url: {
        type: String,
        default: () => props$C.cell.url
      },
      // 链接跳转的方式，内部使用的是uView封装的route方法，可能会进行拦截操作
      linkType: {
        type: String,
        default: () => props$C.cell.linkType
      },
      // 是否开启点击反馈(表现为点击时加上灰色背景)
      clickable: {
        type: Boolean,
        default: () => props$C.cell.clickable
      },
      // 是否展示右侧箭头并开启点击反馈
      isLink: {
        type: Boolean,
        default: () => props$C.cell.isLink
      },
      // 是否显示表单状态下的必填星号(此组件可能会内嵌入input组件)
      required: {
        type: Boolean,
        default: () => props$C.cell.required
      },
      // 右侧的图标箭头
      rightIcon: {
        type: String,
        default: () => props$C.cell.rightIcon
      },
      // 右侧箭头的方向，可选值为：left，up，down
      arrowDirection: {
        type: String,
        default: () => props$C.cell.arrowDirection
      },
      // 左侧图标样式
      iconStyle: {
        type: [Object, String],
        default: () => {
          return props$C.cell.iconStyle;
        }
      },
      // 右侧箭头图标的样式
      rightIconStyle: {
        type: [Object, String],
        default: () => {
          return props$C.cell.rightIconStyle;
        }
      },
      // 标题的样式
      titleStyle: {
        type: [Object, String],
        default: () => {
          return props$C.cell.titleStyle;
        }
      },
      // 单位元的大小，可选值为large
      size: {
        type: String,
        default: () => props$C.cell.size
      },
      // 点击cell是否阻止事件传播
      stop: {
        type: Boolean,
        default: () => props$C.cell.stop
      },
      // 标识符，cell被点击时返回
      name: {
        type: [Number, String],
        default: () => props$C.cell.name
      }
    }
  });
  const _sfc_main$1j = {
    name: "u-cell",
    data() {
      return {};
    },
    mixins: [mpMixin, mixin, props$r],
    computed: {
      titleTextStyle() {
        return addStyle(this.titleStyle);
      }
    },
    emits: ["click"],
    methods: {
      addStyle,
      testEmpty: test.empty,
      // 点击cell
      clickHandler(e) {
        if (this.disabled)
          return;
        this.$emit("click", {
          name: this.name
        });
        this.openPage();
        this.stop && this.preventEvent(e);
      }
    }
  };
  function _sfc_render$1i(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    const _component_u_line = resolveEasycom(vue.resolveDynamicComponent("u-line"), __easycom_0$7);
    return vue.openBlock(), vue.createElementBlock("view", {
      class: vue.normalizeClass(["u-cell", [_ctx.customClass]]),
      style: vue.normalizeStyle([$options.addStyle(_ctx.customStyle)]),
      "hover-class": !_ctx.disabled && (_ctx.clickable || _ctx.isLink) ? "u-cell--clickable" : "",
      "hover-stay-time": 250,
      onClick: _cache[0] || (_cache[0] = (...args) => $options.clickHandler && $options.clickHandler(...args))
    }, [
      vue.createElementVNode(
        "view",
        {
          class: vue.normalizeClass(["u-cell__body", [_ctx.center && "u-cell--center", _ctx.size === "large" && "u-cell__body--large"]])
        },
        [
          vue.createElementVNode("view", { class: "u-cell__body__content" }, [
            _ctx.$slots.icon || _ctx.icon ? (vue.openBlock(), vue.createElementBlock("view", {
              key: 0,
              class: "u-cell__left-icon-wrap"
            }, [
              _ctx.$slots.icon ? vue.renderSlot(_ctx.$slots, "icon", { key: 0 }, void 0, true) : (vue.openBlock(), vue.createBlock(_component_u_icon, {
                key: 1,
                name: _ctx.icon,
                "custom-style": _ctx.iconStyle,
                size: _ctx.size === "large" ? 22 : 18
              }, null, 8, ["name", "custom-style", "size"]))
            ])) : vue.createCommentVNode("v-if", true),
            vue.createElementVNode("view", { class: "u-cell__title" }, [
              vue.createCommentVNode(" 将slot与默认内容用if/else分开主要是因为微信小程序不支持slot嵌套传递，这样才能解决collapse组件的slot不失效问题，label暂时未用到。 "),
              _ctx.$slots.title || !_ctx.title ? vue.renderSlot(_ctx.$slots, "title", { key: 0 }, void 0, true) : (vue.openBlock(), vue.createElementBlock(
                "text",
                {
                  key: 1,
                  class: vue.normalizeClass(["u-cell__title-text", [_ctx.required && "u-cell--required", _ctx.disabled && "u-cell--disabled", _ctx.size === "large" && "u-cell__title-text--large"]]),
                  style: vue.normalizeStyle([$options.titleTextStyle])
                },
                vue.toDisplayString(_ctx.title),
                7
                /* TEXT, CLASS, STYLE */
              )),
              vue.renderSlot(_ctx.$slots, "label", {}, () => [
                _ctx.label ? (vue.openBlock(), vue.createElementBlock(
                  "text",
                  {
                    key: 0,
                    class: vue.normalizeClass(["u-cell__label", [_ctx.disabled && "u-cell--disabled", _ctx.size === "large" && "u-cell__label--large"]])
                  },
                  vue.toDisplayString(_ctx.label),
                  3
                  /* TEXT, CLASS */
                )) : vue.createCommentVNode("v-if", true)
              ], true)
            ])
          ]),
          vue.renderSlot(_ctx.$slots, "value", {}, () => [
            !$options.testEmpty(_ctx.value) ? (vue.openBlock(), vue.createElementBlock(
              "text",
              {
                key: 0,
                class: vue.normalizeClass(["u-cell__value", [_ctx.disabled && "u-cell--disabled", _ctx.size === "large" && "u-cell__value--large"]])
              },
              vue.toDisplayString(_ctx.value),
              3
              /* TEXT, CLASS */
            )) : vue.createCommentVNode("v-if", true)
          ], true),
          _ctx.$slots["right-icon"] || _ctx.isLink ? (vue.openBlock(), vue.createElementBlock(
            "view",
            {
              key: 0,
              class: vue.normalizeClass(["u-cell__right-icon-wrap", [`u-cell__right-icon-wrap--${_ctx.arrowDirection}`]])
            },
            [
              _ctx.rightIcon && !_ctx.$slots["right-icon"] ? (vue.openBlock(), vue.createBlock(_component_u_icon, {
                key: 0,
                name: _ctx.rightIcon,
                "custom-style": _ctx.rightIconStyle,
                color: _ctx.disabled ? "#c8c9cc" : "info",
                size: _ctx.size === "large" ? 18 : 16
              }, null, 8, ["name", "custom-style", "color", "size"])) : vue.renderSlot(_ctx.$slots, "right-icon", { key: 1 }, void 0, true)
            ],
            2
            /* CLASS */
          )) : vue.createCommentVNode("v-if", true),
          _ctx.$slots["righticon"] ? (vue.openBlock(), vue.createElementBlock(
            "view",
            {
              key: 1,
              class: vue.normalizeClass(["u-cell__right-icon-wrap", [`u-cell__right-icon-wrap--${_ctx.arrowDirection}`]])
            },
            [
              vue.renderSlot(_ctx.$slots, "righticon", {}, void 0, true)
            ],
            2
            /* CLASS */
          )) : vue.createCommentVNode("v-if", true)
        ],
        2
        /* CLASS */
      ),
      _ctx.border ? (vue.openBlock(), vue.createBlock(_component_u_line, { key: 0 })) : vue.createCommentVNode("v-if", true)
    ], 14, ["hover-class"]);
  }
  const __easycom_1$7 = /* @__PURE__ */ _export_sfc(_sfc_main$1j, [["render", _sfc_render$1i], ["__scopeId", "data-v-3fd6feca"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-cell/u-cell.vue"]]);
  const props$q = defineMixin({
    props: {
      // 分组标题
      title: {
        type: String,
        default: () => props$C.cellGroup.title
      },
      // 是否显示外边框
      border: {
        type: Boolean,
        default: () => props$C.cellGroup.border
      }
    }
  });
  const _sfc_main$1i = {
    name: "u-cell-group",
    mixins: [mpMixin, mixin, props$q],
    methods: {
      addStyle
    }
  };
  function _sfc_render$1h(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_line = resolveEasycom(vue.resolveDynamicComponent("u-line"), __easycom_0$7);
    return vue.openBlock(), vue.createElementBlock(
      "view",
      {
        style: vue.normalizeStyle([$options.addStyle(_ctx.customStyle)]),
        class: vue.normalizeClass([[_ctx.customClass], "u-cell-group"])
      },
      [
        _ctx.title ? (vue.openBlock(), vue.createElementBlock("view", {
          key: 0,
          class: "u-cell-group__title"
        }, [
          vue.renderSlot(_ctx.$slots, "title", {}, () => [
            vue.createElementVNode(
              "text",
              { class: "u-cell-group__title__text" },
              vue.toDisplayString(_ctx.title),
              1
              /* TEXT */
            )
          ], true)
        ])) : vue.createCommentVNode("v-if", true),
        vue.createElementVNode("view", { class: "u-cell-group__wrapper" }, [
          _ctx.border ? (vue.openBlock(), vue.createBlock(_component_u_line, { key: 0 })) : vue.createCommentVNode("v-if", true),
          vue.renderSlot(_ctx.$slots, "default", {}, void 0, true)
        ])
      ],
      6
      /* CLASS, STYLE */
    );
  }
  const __easycom_2$3 = /* @__PURE__ */ _export_sfc(_sfc_main$1i, [["render", _sfc_render$1h], ["__scopeId", "data-v-014d39dc"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-cell-group/u-cell-group.vue"]]);
  const props$p = defineMixin({
    props: {
      // 是否显示组件
      show: {
        type: Boolean,
        default: () => props$C.loadingIcon.show
      },
      // 颜色
      color: {
        type: String,
        default: () => props$C.loadingIcon.color
      },
      // 提示文字颜色
      textColor: {
        type: String,
        default: () => props$C.loadingIcon.textColor
      },
      // 文字和图标是否垂直排列
      vertical: {
        type: Boolean,
        default: () => props$C.loadingIcon.vertical
      },
      // 模式选择，circle-圆形，spinner-花朵形，semicircle-半圆形
      mode: {
        type: String,
        default: () => props$C.loadingIcon.mode
      },
      // 图标大小，单位默认px
      size: {
        type: [String, Number],
        default: () => props$C.loadingIcon.size
      },
      // 文字大小
      textSize: {
        type: [String, Number],
        default: () => props$C.loadingIcon.textSize
      },
      // 文字内容
      text: {
        type: [String, Number],
        default: () => props$C.loadingIcon.text
      },
      // 动画模式
      timingFunction: {
        type: String,
        default: () => props$C.loadingIcon.timingFunction
      },
      // 动画执行周期时间
      duration: {
        type: [String, Number],
        default: () => props$C.loadingIcon.duration
      },
      // mode=circle时的暗边颜色
      inactiveColor: {
        type: String,
        default: () => props$C.loadingIcon.inactiveColor
      }
    }
  });
  function colorGradient(startColor = "rgb(0, 0, 0)", endColor = "rgb(255, 255, 255)", step = 10) {
    const startRGB = hexToRgb(startColor, false);
    const startR = startRGB[0];
    const startG = startRGB[1];
    const startB = startRGB[2];
    const endRGB = hexToRgb(endColor, false);
    const endR = endRGB[0];
    const endG = endRGB[1];
    const endB = endRGB[2];
    const sR = (endR - startR) / step;
    const sG = (endG - startG) / step;
    const sB = (endB - startB) / step;
    const colorArr = [];
    for (let i = 0; i < step; i++) {
      let hex = rgbToHex(`rgb(${Math.round(sR * i + startR)},${Math.round(sG * i + startG)},${Math.round(sB * i + startB)})`);
      if (i === 0)
        hex = rgbToHex(startColor);
      if (i === step - 1)
        hex = rgbToHex(endColor);
      colorArr.push(hex);
    }
    return colorArr;
  }
  function hexToRgb(sColor, str = true) {
    const reg = /^#([0-9a-fA-f]{3}|[0-9a-fA-f]{6})$/;
    sColor = String(sColor).toLowerCase();
    if (sColor && reg.test(sColor)) {
      if (sColor.length === 4) {
        let sColorNew = "#";
        for (let i = 1; i < 4; i += 1) {
          sColorNew += sColor.slice(i, i + 1).concat(sColor.slice(i, i + 1));
        }
        sColor = sColorNew;
      }
      const sColorChange = [];
      for (let i = 1; i < 7; i += 2) {
        sColorChange.push(parseInt(`0x${sColor.slice(i, i + 2)}`));
      }
      if (!str) {
        return sColorChange;
      }
      return `rgb(${sColorChange[0]},${sColorChange[1]},${sColorChange[2]})`;
    }
    if (/^(rgb|RGB)/.test(sColor)) {
      const arr = sColor.replace(/(?:\(|\)|rgb|RGB)*/g, "").split(",");
      return arr.map((val) => Number(val));
    }
    return sColor;
  }
  function rgbToHex(rgb) {
    const _this = rgb;
    const reg = /^#([0-9a-fA-f]{3}|[0-9a-fA-f]{6})$/;
    if (/^(rgb|RGB)/.test(_this)) {
      const aColor = _this.replace(/(?:\(|\)|rgb|RGB)*/g, "").split(",");
      let strHex = "#";
      for (let i = 0; i < aColor.length; i++) {
        let hex = Number(aColor[i]).toString(16);
        hex = String(hex).length == 1 ? `${0}${hex}` : hex;
        if (hex === "0") {
          hex += hex;
        }
        strHex += hex;
      }
      if (strHex.length !== 7) {
        strHex = _this;
      }
      return strHex;
    }
    if (reg.test(_this)) {
      const aNum = _this.replace(/#/, "").split("");
      if (aNum.length === 6) {
        return _this;
      }
      if (aNum.length === 3) {
        let numHex = "#";
        for (let i = 0; i < aNum.length; i += 1) {
          numHex += aNum[i] + aNum[i];
        }
        return numHex;
      }
    } else {
      return _this;
    }
  }
  function colorToRgba(color2, alpha) {
    color2 = rgbToHex(color2);
    const reg = /^#([0-9a-fA-f]{3}|[0-9a-fA-f]{6})$/;
    let sColor = String(color2).toLowerCase();
    if (sColor && reg.test(sColor)) {
      if (sColor.length === 4) {
        let sColorNew = "#";
        for (let i = 1; i < 4; i += 1) {
          sColorNew += sColor.slice(i, i + 1).concat(sColor.slice(i, i + 1));
        }
        sColor = sColorNew;
      }
      const sColorChange = [];
      for (let i = 1; i < 7; i += 2) {
        sColorChange.push(parseInt(`0x${sColor.slice(i, i + 2)}`));
      }
      return `rgba(${sColorChange.join(",")},${alpha})`;
    }
    return sColor;
  }
  const colorGradient$1 = {
    colorGradient,
    hexToRgb,
    rgbToHex,
    colorToRgba
  };
  const _sfc_main$1h = {
    name: "u-loading-icon",
    mixins: [mpMixin, mixin, props$p],
    data() {
      return {
        // Array.form可以通过一个伪数组对象创建指定长度的数组
        // https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Array/from
        array12: Array.from({
          length: 12
        }),
        // 这里需要设置默认值为360，否则在安卓nvue上，会延迟一个duration周期后才执行
        // 在iOS nvue上，则会一开始默认执行两个周期的动画
        aniAngel: 360,
        // 动画旋转角度
        webviewHide: false,
        // 监听webview的状态，如果隐藏了页面，则停止动画，以免性能消耗
        loading: false
        // 是否运行中，针对nvue使用
      };
    },
    computed: {
      // 当为circle类型时，给其另外三边设置一个更轻一些的颜色
      // 之所以需要这么做的原因是，比如父组件传了color为红色，那么需要另外的三个边为浅红色
      // 而不能是固定的某一个其他颜色(因为这个固定的颜色可能浅蓝，导致效果没有那么细腻良好)
      otherBorderColor() {
        const lightColor = colorGradient(this.color, "#ffffff", 100)[80];
        if (this.mode === "circle") {
          return this.inactiveColor ? this.inactiveColor : lightColor;
        } else {
          return "transparent";
        }
      }
    },
    watch: {
      show(n) {
      }
    },
    mounted() {
      this.init();
    },
    methods: {
      addUnit,
      addStyle,
      init() {
        setTimeout(() => {
          this.show && this.addEventListenerToWebview();
        }, 20);
      },
      // 监听webview的显示与隐藏
      addEventListenerToWebview() {
        const pages2 = getCurrentPages();
        const page2 = pages2[pages2.length - 1];
        const currentWebview = page2.$getAppWebview();
        currentWebview.addEventListener("hide", () => {
          this.webviewHide = true;
        });
        currentWebview.addEventListener("show", () => {
          this.webviewHide = false;
        });
      }
    }
  };
  function _sfc_render$1g(_ctx, _cache, $props, $setup, $data, $options) {
    return _ctx.show ? (vue.openBlock(), vue.createElementBlock(
      "view",
      {
        key: 0,
        class: vue.normalizeClass(["u-loading-icon", [_ctx.vertical && "u-loading-icon--vertical"]]),
        style: vue.normalizeStyle([$options.addStyle(_ctx.customStyle)])
      },
      [
        !$data.webviewHide ? (vue.openBlock(), vue.createElementBlock(
          "view",
          {
            key: 0,
            class: vue.normalizeClass(["u-loading-icon__spinner", [`u-loading-icon__spinner--${_ctx.mode}`]]),
            ref: "ani",
            style: vue.normalizeStyle({
              color: _ctx.color,
              width: $options.addUnit(_ctx.size),
              height: $options.addUnit(_ctx.size),
              borderTopColor: _ctx.color,
              borderBottomColor: $options.otherBorderColor,
              borderLeftColor: $options.otherBorderColor,
              borderRightColor: $options.otherBorderColor,
              "animation-duration": `${_ctx.duration}ms`,
              "animation-timing-function": _ctx.mode === "semicircle" || _ctx.mode === "circle" ? _ctx.timingFunction : ""
            })
          },
          [
            _ctx.mode === "spinner" ? (vue.openBlock(true), vue.createElementBlock(
              vue.Fragment,
              { key: 0 },
              vue.renderList($data.array12, (item, index2) => {
                return vue.openBlock(), vue.createElementBlock("view", {
                  key: index2,
                  class: "u-loading-icon__dot"
                });
              }),
              128
              /* KEYED_FRAGMENT */
            )) : vue.createCommentVNode("v-if", true)
          ],
          6
          /* CLASS, STYLE */
        )) : vue.createCommentVNode("v-if", true),
        _ctx.text ? (vue.openBlock(), vue.createElementBlock(
          "text",
          {
            key: 1,
            class: "u-loading-icon__text",
            style: vue.normalizeStyle({
              fontSize: $options.addUnit(_ctx.textSize),
              color: _ctx.textColor
            })
          },
          vue.toDisplayString(_ctx.text),
          5
          /* TEXT, STYLE */
        )) : vue.createCommentVNode("v-if", true)
      ],
      6
      /* CLASS, STYLE */
    )) : vue.createCommentVNode("v-if", true);
  }
  const __easycom_1$6 = /* @__PURE__ */ _export_sfc(_sfc_main$1h, [["render", _sfc_render$1g], ["__scopeId", "data-v-2af81691"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-loading-icon/u-loading-icon.vue"]]);
  const props$o = defineMixin({
    props: {
      // 是否细边框
      hairline: {
        type: Boolean,
        default: () => props$C.button.hairline
      },
      // 按钮的预置样式，info，primary，error，warning，success
      type: {
        type: String,
        default: () => props$C.button.type
      },
      // 按钮尺寸，large，normal，small，mini
      size: {
        type: String,
        default: () => props$C.button.size
      },
      // 按钮形状，circle（两边为半圆），square（带圆角）
      shape: {
        type: String,
        default: () => props$C.button.shape
      },
      // 按钮是否镂空
      plain: {
        type: Boolean,
        default: () => props$C.button.plain
      },
      // 是否禁止状态
      disabled: {
        type: Boolean,
        default: () => props$C.button.disabled
      },
      // 是否加载中
      loading: {
        type: Boolean,
        default: () => props$C.button.loading
      },
      // 加载中提示文字
      loadingText: {
        type: [String, Number],
        default: () => props$C.button.loadingText
      },
      // 加载状态图标类型
      loadingMode: {
        type: String,
        default: () => props$C.button.loadingMode
      },
      // 加载图标大小
      loadingSize: {
        type: [String, Number],
        default: () => props$C.button.loadingSize
      },
      // 开放能力，具体请看uniapp稳定关于button组件部分说明
      // https://uniapp.dcloud.io/component/button
      openType: {
        type: String,
        default: () => props$C.button.openType
      },
      // 用于 <form> 组件，点击分别会触发 <form> 组件的 submit/reset 事件
      // 取值为submit（提交表单），reset（重置表单）
      formType: {
        type: String,
        default: () => props$C.button.formType
      },
      // 打开 APP 时，向 APP 传递的参数，open-type=launchApp时有效
      // 只微信小程序、QQ小程序有效
      appParameter: {
        type: String,
        default: () => props$C.button.appParameter
      },
      // 指定是否阻止本节点的祖先节点出现点击态，微信小程序有效
      hoverStopPropagation: {
        type: Boolean,
        default: () => props$C.button.hoverStopPropagation
      },
      // 指定返回用户信息的语言，zh_CN 简体中文，zh_TW 繁体中文，en 英文。只微信小程序有效
      lang: {
        type: String,
        default: () => props$C.button.lang
      },
      // 会话来源，open-type="contact"时有效。只微信小程序有效
      sessionFrom: {
        type: String,
        default: () => props$C.button.sessionFrom
      },
      // 会话内消息卡片标题，open-type="contact"时有效
      // 默认当前标题，只微信小程序有效
      sendMessageTitle: {
        type: String,
        default: () => props$C.button.sendMessageTitle
      },
      // 会话内消息卡片点击跳转小程序路径，open-type="contact"时有效
      // 默认当前分享路径，只微信小程序有效
      sendMessagePath: {
        type: String,
        default: () => props$C.button.sendMessagePath
      },
      // 会话内消息卡片图片，open-type="contact"时有效
      // 默认当前页面截图，只微信小程序有效
      sendMessageImg: {
        type: String,
        default: () => props$C.button.sendMessageImg
      },
      // 是否显示会话内消息卡片，设置此参数为 true，用户进入客服会话会在右下角显示"可能要发送的小程序"提示，
      // 用户点击后可以快速发送小程序消息，open-type="contact"时有效
      showMessageCard: {
        type: Boolean,
        default: () => props$C.button.showMessageCard
      },
      // 额外传参参数，用于小程序的data-xxx属性，通过target.dataset.name获取
      dataName: {
        type: String,
        default: () => props$C.button.dataName
      },
      // 节流，一定时间内只能触发一次
      throttleTime: {
        type: [String, Number],
        default: () => props$C.button.throttleTime
      },
      // 按住后多久出现点击态，单位毫秒
      hoverStartTime: {
        type: [String, Number],
        default: () => props$C.button.hoverStartTime
      },
      // 手指松开后点击态保留时间，单位毫秒
      hoverStayTime: {
        type: [String, Number],
        default: () => props$C.button.hoverStayTime
      },
      // 按钮文字，之所以通过props传入，是因为slot传入的话
      // nvue中无法控制文字的样式
      text: {
        type: [String, Number],
        default: () => props$C.button.text
      },
      // 按钮图标
      icon: {
        type: String,
        default: () => props$C.button.icon
      },
      // 按钮图标
      iconColor: {
        type: String,
        default: () => props$C.button.icon
      },
      // 按钮颜色，支持传入linear-gradient渐变色
      color: {
        type: String,
        default: () => props$C.button.color
      },
      // 停止冒泡
      stop: {
        type: Boolean,
        default: () => props$C.button.stop
      }
    }
  });
  let flag;
  function throttle(func2, wait = 500, immediate = true) {
    if (immediate) {
      if (!flag) {
        flag = true;
        typeof func2 === "function" && func2();
        setTimeout(() => {
          flag = false;
        }, wait);
      }
    } else if (!flag) {
      flag = true;
      setTimeout(() => {
        flag = false;
        typeof func2 === "function" && func2();
      }, wait);
    }
  }
  const _sfc_main$1g = {
    name: "u-button",
    mixins: [mpMixin, mixin, props$o],
    data() {
      return {};
    },
    computed: {
      // 生成bem风格的类名
      bemClass() {
        if (!this.color) {
          return this.bem(
            "button",
            ["type", "shape", "size"],
            ["disabled", "plain", "hairline"]
          );
        } else {
          return this.bem(
            "button",
            ["shape", "size"],
            ["disabled", "plain", "hairline"]
          );
        }
      },
      loadingColor() {
        if (this.plain) {
          return this.color ? this.color : color[`u-${this.type}`];
        }
        if (this.type === "info") {
          return "#c9c9c9";
        }
        return "rgb(200, 200, 200)";
      },
      iconColorCom() {
        if (this.iconColor)
          return this.iconColor;
        if (this.plain) {
          return this.color ? this.color : this.type;
        } else {
          return this.type === "info" ? "#000000" : "#ffffff";
        }
      },
      baseColor() {
        let style = {};
        if (this.color) {
          style.color = this.plain ? this.color : "white";
          if (!this.plain) {
            style["background-color"] = this.color;
          }
          if (this.color.indexOf("gradient") !== -1) {
            style.borderTopWidth = 0;
            style.borderRightWidth = 0;
            style.borderBottomWidth = 0;
            style.borderLeftWidth = 0;
            if (!this.plain) {
              style.backgroundImage = this.color;
            }
          } else {
            style.borderColor = this.color;
            style.borderWidth = "1px";
            style.borderStyle = "solid";
          }
        }
        return style;
      },
      // nvue版本按钮的字体不会继承父组件的颜色，需要对每一个text组件进行单独的设置
      nvueTextStyle() {
        let style = {};
        if (this.type === "info") {
          style.color = "#323233";
        }
        if (this.color) {
          style.color = this.plain ? this.color : "white";
        }
        style.fontSize = this.textSize + "px";
        return style;
      },
      // 字体大小
      textSize() {
        let fontSize = 14, { size } = this;
        if (size === "large")
          fontSize = 16;
        if (size === "normal")
          fontSize = 14;
        if (size === "small")
          fontSize = 12;
        if (size === "mini")
          fontSize = 10;
        return fontSize;
      }
    },
    emits: [
      "click",
      "getphonenumber",
      "getuserinfo",
      "error",
      "opensetting",
      "launchapp",
      "agreeprivacyauthorization"
    ],
    methods: {
      addStyle,
      clickHandler(e) {
        if (!this.disabled && !this.loading) {
          throttle(() => {
            this.$emit("click", e);
          }, this.throttleTime);
        }
        this.stop && this.preventEvent(e);
      },
      // 下面为对接uniapp官方按钮开放能力事件回调的对接
      getphonenumber(res) {
        this.$emit("getphonenumber", res);
      },
      getuserinfo(res) {
        this.$emit("getuserinfo", res);
      },
      error(res) {
        this.$emit("error", res);
      },
      opensetting(res) {
        this.$emit("opensetting", res);
      },
      launchapp(res) {
        this.$emit("launchapp", res);
      },
      agreeprivacyauthorization(res) {
        this.$emit("agreeprivacyauthorization", res);
      }
    }
  };
  function _sfc_render$1f(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_loading_icon = resolveEasycom(vue.resolveDynamicComponent("u-loading-icon"), __easycom_1$6);
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    return vue.openBlock(), vue.createElementBlock("button", {
      "hover-start-time": Number(_ctx.hoverStartTime),
      "hover-stay-time": Number(_ctx.hoverStayTime),
      "form-type": _ctx.formType,
      "open-type": _ctx.openType,
      "app-parameter": _ctx.appParameter,
      "hover-stop-propagation": _ctx.hoverStopPropagation,
      "send-message-title": _ctx.sendMessageTitle,
      "send-message-path": _ctx.sendMessagePath,
      lang: _ctx.lang,
      "data-name": _ctx.dataName,
      "session-from": _ctx.sessionFrom,
      "send-message-img": _ctx.sendMessageImg,
      "show-message-card": _ctx.showMessageCard,
      onGetphonenumber: _cache[0] || (_cache[0] = (...args) => $options.getphonenumber && $options.getphonenumber(...args)),
      onGetuserinfo: _cache[1] || (_cache[1] = (...args) => $options.getuserinfo && $options.getuserinfo(...args)),
      onError: _cache[2] || (_cache[2] = (...args) => $options.error && $options.error(...args)),
      onOpensetting: _cache[3] || (_cache[3] = (...args) => $options.opensetting && $options.opensetting(...args)),
      onLaunchapp: _cache[4] || (_cache[4] = (...args) => $options.launchapp && $options.launchapp(...args)),
      onAgreeprivacyauthorization: _cache[5] || (_cache[5] = (...args) => $options.agreeprivacyauthorization && $options.agreeprivacyauthorization(...args)),
      "hover-class": !_ctx.disabled && !_ctx.loading ? "u-button--active" : "",
      class: vue.normalizeClass(["u-button u-reset-button", $options.bemClass]),
      style: vue.normalizeStyle([$options.baseColor, $options.addStyle(_ctx.customStyle)]),
      onClick: _cache[6] || (_cache[6] = (...args) => $options.clickHandler && $options.clickHandler(...args))
    }, [
      _ctx.loading ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 0 },
        [
          vue.createVNode(_component_u_loading_icon, {
            mode: _ctx.loadingMode,
            size: _ctx.loadingSize * 1.15,
            color: $options.loadingColor
          }, null, 8, ["mode", "size", "color"]),
          vue.createElementVNode(
            "text",
            {
              class: "u-button__loading-text",
              style: vue.normalizeStyle([{ fontSize: $options.textSize + "px" }])
            },
            vue.toDisplayString(_ctx.loadingText || _ctx.text),
            5
            /* TEXT, STYLE */
          )
        ],
        64
        /* STABLE_FRAGMENT */
      )) : (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 1 },
        [
          _ctx.icon ? (vue.openBlock(), vue.createBlock(_component_u_icon, {
            key: 0,
            name: _ctx.icon,
            color: $options.iconColorCom,
            size: $options.textSize * 1.35,
            customStyle: { marginRight: "2px" }
          }, null, 8, ["name", "color", "size"])) : vue.createCommentVNode("v-if", true),
          vue.renderSlot(_ctx.$slots, "default", {}, () => [
            vue.createElementVNode(
              "text",
              {
                class: "u-button__text",
                style: vue.normalizeStyle([{ fontSize: $options.textSize + "px" }])
              },
              vue.toDisplayString(_ctx.text),
              5
              /* TEXT, STYLE */
            )
          ], true)
        ],
        64
        /* STABLE_FRAGMENT */
      ))
    ], 46, ["hover-start-time", "hover-stay-time", "form-type", "open-type", "app-parameter", "hover-stop-propagation", "send-message-title", "send-message-path", "lang", "data-name", "session-from", "send-message-img", "show-message-card", "hover-class"]);
  }
  const __easycom_5$1 = /* @__PURE__ */ _export_sfc(_sfc_main$1g, [["render", _sfc_render$1f], ["__scopeId", "data-v-5ce41ee6"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-button/u-button.vue"]]);
  const props$n = defineMixin({
    props: {
      // 是否展示组件
      show: {
        type: Boolean,
        default: () => props$C.transition.show
      },
      // 使用的动画模式
      mode: {
        type: String,
        default: () => props$C.transition.mode
      },
      // 动画的执行时间，单位ms
      duration: {
        type: [String, Number],
        default: () => props$C.transition.duration
      },
      // 使用的动画过渡函数
      timingFunction: {
        type: String,
        default: () => props$C.transition.timingFunction
      }
    }
  });
  const getClassNames = (name) => ({
    enter: `u-${name}-enter u-${name}-enter-active`,
    "enter-to": `u-${name}-enter-to u-${name}-enter-active`,
    leave: `u-${name}-leave u-${name}-leave-active`,
    "leave-to": `u-${name}-leave-to u-${name}-leave-active`
  });
  const transitionMixin = {
    methods: {
      // 组件被点击发出事件
      clickHandler() {
        this.$emit("click");
      },
      // vue版本的组件进场处理
      async vueEnter() {
        const classNames = getClassNames(this.mode);
        this.status = "enter";
        this.$emit("beforeEnter");
        this.inited = true;
        this.display = true;
        this.classes = classNames.enter;
        await vue.nextTick();
        {
          await sleep(20);
          this.$emit("enter");
          this.transitionEnded = false;
          this.$emit("afterEnter");
          this.classes = classNames["enter-to"];
        }
      },
      // 动画离场处理
      async vueLeave() {
        if (!this.display)
          return;
        const classNames = getClassNames(this.mode);
        this.status = "leave";
        this.$emit("beforeLeave");
        this.classes = classNames.leave;
        await vue.nextTick();
        {
          this.transitionEnded = false;
          this.$emit("leave");
          setTimeout(this.onTransitionEnd, this.duration);
          this.classes = classNames["leave-to"];
        }
      },
      // 完成过渡后触发
      onTransitionEnd() {
        if (this.transitionEnded)
          return;
        this.transitionEnded = true;
        this.$emit(this.status === "leave" ? "afterLeave" : "afterEnter");
        if (!this.show && this.display) {
          this.display = false;
          this.inited = false;
        }
      }
    }
  };
  const _sfc_main$1f = {
    name: "u-transition",
    data() {
      return {
        inited: false,
        // 是否显示/隐藏组件
        viewStyle: {},
        // 组件内部的样式
        status: "",
        // 记录组件动画的状态
        transitionEnded: false,
        // 组件是否结束的标记
        display: false,
        // 组件是否展示
        classes: ""
        // 应用的类名
      };
    },
    emits: ["click", "beforeEnter", "enter", "afterEnter", "beforeLeave", "leave", "afterLeave"],
    computed: {
      mergeStyle() {
        const { viewStyle, customStyle } = this;
        return {
          transitionDuration: `${this.duration}ms`,
          // display: `${this.display ? '' : 'none'}`,
          transitionTimingFunction: this.timingFunction,
          // 避免自定义样式影响到动画属性，所以写在viewStyle前面
          ...addStyle(customStyle),
          ...viewStyle
        };
      }
    },
    // 将mixin挂在到组件中，实际上为一个vue格式对象。
    mixins: [mpMixin, mixin, transitionMixin, props$n],
    watch: {
      show: {
        handler(newVal) {
          newVal ? this.vueEnter() : this.vueLeave();
        },
        // 表示同时监听初始化时的props的show的意思
        immediate: true
      }
    }
  };
  function _sfc_render$1e(_ctx, _cache, $props, $setup, $data, $options) {
    return $data.inited ? (vue.openBlock(), vue.createElementBlock(
      "view",
      {
        key: 0,
        class: vue.normalizeClass(["u-transition", $data.classes]),
        ref: "u-transition",
        onClick: _cache[0] || (_cache[0] = (...args) => _ctx.clickHandler && _ctx.clickHandler(...args)),
        style: vue.normalizeStyle([$options.mergeStyle]),
        onTouchmove: _cache[1] || (_cache[1] = (...args) => _ctx.noop && _ctx.noop(...args))
      },
      [
        vue.renderSlot(_ctx.$slots, "default", {}, void 0, true)
      ],
      38
      /* CLASS, STYLE, NEED_HYDRATION */
    )) : vue.createCommentVNode("v-if", true);
  }
  const __easycom_4$4 = /* @__PURE__ */ _export_sfc(_sfc_main$1f, [["render", _sfc_render$1e], ["__scopeId", "data-v-5cec8177"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-transition/u-transition.vue"]]);
  const props$m = defineMixin({
    props: {
      // 是否显示遮罩
      show: {
        type: Boolean,
        default: () => props$C.overlay.show
      },
      // 层级z-index
      zIndex: {
        type: [String, Number],
        default: () => props$C.overlay.zIndex
      },
      // 遮罩的过渡时间，单位为ms
      duration: {
        type: [String, Number],
        default: () => props$C.overlay.duration
      },
      // 不透明度值，当做rgba的第四个参数
      opacity: {
        type: [String, Number],
        default: () => props$C.overlay.opacity
      }
    }
  });
  const _sfc_main$1e = {
    name: "u-overlay",
    mixins: [mpMixin, mixin, props$m],
    computed: {
      overlayStyle() {
        const style = {
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: this.zIndex,
          bottom: 0,
          "background-color": `rgba(0, 0, 0, ${this.opacity})`
        };
        return deepMerge$2(style, addStyle(this.customStyle));
      }
    },
    emits: ["click"],
    methods: {
      clickHandler() {
        this.$emit("click");
      }
    }
  };
  function _sfc_render$1d(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_transition = resolveEasycom(vue.resolveDynamicComponent("u-transition"), __easycom_4$4);
    return vue.openBlock(), vue.createBlock(_component_u_transition, {
      show: _ctx.show,
      "custom-class": "u-overlay",
      duration: _ctx.duration,
      "custom-style": $options.overlayStyle,
      onClick: $options.clickHandler
    }, {
      default: vue.withCtx(() => [
        vue.renderSlot(_ctx.$slots, "default", {}, void 0, true)
      ]),
      _: 3
      /* FORWARDED */
    }, 8, ["show", "duration", "custom-style", "onClick"]);
  }
  const __easycom_0$6 = /* @__PURE__ */ _export_sfc(_sfc_main$1e, [["render", _sfc_render$1d], ["__scopeId", "data-v-9112bed9"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-overlay/u-overlay.vue"]]);
  const props$l = defineMixin({
    props: {
      bgColor: {
        type: String,
        default: () => props$C.statusBar.bgColor
      }
    }
  });
  const _sfc_main$1d = {
    name: "u-status-bar",
    mixins: [mpMixin, mixin, props$l],
    data() {
      return {};
    },
    computed: {
      style() {
        const style = {};
        style.height = addUnit(sys().statusBarHeight, "px");
        style.backgroundColor = this.bgColor;
        return deepMerge$2(style, addStyle(this.customStyle));
      }
    }
  };
  function _sfc_render$1c(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock(
      "view",
      {
        style: vue.normalizeStyle([$options.style]),
        class: "u-status-bar"
      },
      [
        vue.renderSlot(_ctx.$slots, "default", {}, void 0, true)
      ],
      4
      /* STYLE */
    );
  }
  const __easycom_0$5 = /* @__PURE__ */ _export_sfc(_sfc_main$1d, [["render", _sfc_render$1c], ["__scopeId", "data-v-eb8e0cdd"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-status-bar/u-status-bar.vue"]]);
  const props$k = defineMixin({
    props: {
      // 是否展示弹窗
      show: {
        type: Boolean,
        default: () => props$C.popup.show
      },
      // 是否显示遮罩
      overlay: {
        type: Boolean,
        default: () => props$C.popup.overlay
      },
      // 弹出的方向，可选值为 top bottom right left center
      mode: {
        type: String,
        default: () => props$C.popup.mode
      },
      // 动画时长，单位ms
      duration: {
        type: [String, Number],
        default: () => props$C.popup.duration
      },
      // 是否显示关闭图标
      closeable: {
        type: Boolean,
        default: () => props$C.popup.closeable
      },
      // 自定义遮罩的样式
      overlayStyle: {
        type: [Object, String],
        default: () => props$C.popup.overlayStyle
      },
      // 点击遮罩是否关闭弹窗
      closeOnClickOverlay: {
        type: Boolean,
        default: () => props$C.popup.closeOnClickOverlay
      },
      // 层级
      zIndex: {
        type: [String, Number],
        default: () => props$C.popup.zIndex
      },
      // 是否为iPhoneX留出底部安全距离
      safeAreaInsetBottom: {
        type: Boolean,
        default: () => props$C.popup.safeAreaInsetBottom
      },
      // 是否留出顶部安全距离（状态栏高度）
      safeAreaInsetTop: {
        type: Boolean,
        default: () => props$C.popup.safeAreaInsetTop
      },
      // 自定义关闭图标位置，top-left为左上角，top-right为右上角，bottom-left为左下角，bottom-right为右下角
      closeIconPos: {
        type: String,
        default: () => props$C.popup.closeIconPos
      },
      // 是否显示圆角
      round: {
        type: [Boolean, String, Number],
        default: () => props$C.popup.round
      },
      // mode=center，也即中部弹出时，是否使用缩放模式
      zoom: {
        type: Boolean,
        default: () => props$C.popup.zoom
      },
      // 弹窗背景色，设置为transparent可去除白色背景
      bgColor: {
        type: String,
        default: () => props$C.popup.bgColor
      },
      // 遮罩的透明度，0-1之间
      overlayOpacity: {
        type: [Number, String],
        default: () => props$C.popup.overlayOpacity
      }
    }
  });
  const _sfc_main$1c = {
    name: "u-popup",
    mixins: [mpMixin, mixin, props$k],
    data() {
      return {
        overlayDuration: this.duration + 50
      };
    },
    watch: {
      show(newValue, oldValue) {
      }
    },
    computed: {
      transitionStyle() {
        const style = {
          zIndex: this.zIndex,
          position: "fixed",
          display: "flex"
        };
        style[this.mode] = 0;
        if (this.mode === "left") {
          return deepMerge$2(style, {
            bottom: 0,
            top: 0
          });
        } else if (this.mode === "right") {
          return deepMerge$2(style, {
            bottom: 0,
            top: 0
          });
        } else if (this.mode === "top") {
          return deepMerge$2(style, {
            left: 0,
            right: 0
          });
        } else if (this.mode === "bottom") {
          return deepMerge$2(style, {
            left: 0,
            right: 0
          });
        } else if (this.mode === "center") {
          return deepMerge$2(style, {
            alignItems: "center",
            "justify-content": "center",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0
          });
        }
      },
      contentStyle() {
        const style = {};
        sys();
        if (this.mode !== "center") {
          style.flex = 1;
        }
        if (this.bgColor) {
          style.backgroundColor = this.bgColor;
        }
        if (this.round) {
          const value2 = addUnit(this.round);
          if (this.mode === "top") {
            style.borderBottomLeftRadius = value2;
            style.borderBottomRightRadius = value2;
          } else if (this.mode === "bottom") {
            style.borderTopLeftRadius = value2;
            style.borderTopRightRadius = value2;
          } else if (this.mode === "center") {
            style.borderRadius = value2;
          }
        }
        return deepMerge$2(style, addStyle(this.customStyle));
      },
      position() {
        if (this.mode === "center") {
          return this.zoom ? "fade-zoom" : "fade";
        }
        if (this.mode === "left") {
          return "slide-left";
        }
        if (this.mode === "right") {
          return "slide-right";
        }
        if (this.mode === "bottom") {
          return "slide-up";
        }
        if (this.mode === "top") {
          return "slide-down";
        }
      }
    },
    emits: ["open", "close", "click", "update:show"],
    methods: {
      // 点击遮罩
      overlayClick() {
        if (this.closeOnClickOverlay) {
          this.$emit("update:show", false);
          this.$emit("close");
        }
      },
      close(e) {
        this.$emit("update:show", false);
        this.$emit("close");
      },
      afterEnter() {
        this.$emit("open");
      },
      clickHandler() {
        if (this.mode === "center") {
          this.overlayClick();
        }
        this.$emit("click");
      }
    }
  };
  function _sfc_render$1b(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_overlay = resolveEasycom(vue.resolveDynamicComponent("u-overlay"), __easycom_0$6);
    const _component_u_status_bar = resolveEasycom(vue.resolveDynamicComponent("u-status-bar"), __easycom_0$5);
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    const _component_u_safe_bottom = resolveEasycom(vue.resolveDynamicComponent("u-safe-bottom"), __easycom_3$3);
    const _component_u_transition = resolveEasycom(vue.resolveDynamicComponent("u-transition"), __easycom_4$4);
    return vue.openBlock(), vue.createElementBlock(
      "view",
      {
        class: vue.normalizeClass(["u-popup", [_ctx.customClass]])
      },
      [
        _ctx.overlay ? (vue.openBlock(), vue.createBlock(_component_u_overlay, {
          key: 0,
          show: _ctx.show,
          onClick: $options.overlayClick,
          zIndex: _ctx.zIndex,
          duration: $data.overlayDuration,
          customStyle: _ctx.overlayStyle,
          opacity: _ctx.overlayOpacity
        }, null, 8, ["show", "onClick", "zIndex", "duration", "customStyle", "opacity"])) : vue.createCommentVNode("v-if", true),
        vue.createVNode(_component_u_transition, {
          show: _ctx.show,
          customStyle: $options.transitionStyle,
          mode: $options.position,
          duration: _ctx.duration,
          onAfterEnter: $options.afterEnter,
          onClick: $options.clickHandler
        }, {
          default: vue.withCtx(() => [
            vue.createElementVNode(
              "view",
              {
                class: "u-popup__content",
                style: vue.normalizeStyle([$options.contentStyle]),
                onClick: _cache[1] || (_cache[1] = vue.withModifiers((...args) => _ctx.noop && _ctx.noop(...args), ["stop"]))
              },
              [
                _ctx.safeAreaInsetTop ? (vue.openBlock(), vue.createBlock(_component_u_status_bar, { key: 0 })) : vue.createCommentVNode("v-if", true),
                vue.renderSlot(_ctx.$slots, "default", {}, void 0, true),
                _ctx.closeable ? (vue.openBlock(), vue.createElementBlock(
                  "view",
                  {
                    key: 1,
                    onClick: _cache[0] || (_cache[0] = vue.withModifiers((...args) => $options.close && $options.close(...args), ["stop"])),
                    class: vue.normalizeClass(["u-popup__content__close", ["u-popup__content__close--" + _ctx.closeIconPos]]),
                    "hover-class": "u-popup__content__close--hover",
                    "hover-stay-time": "150"
                  },
                  [
                    vue.createVNode(_component_u_icon, {
                      name: "close",
                      color: "#909399",
                      size: "18",
                      bold: ""
                    })
                  ],
                  2
                  /* CLASS */
                )) : vue.createCommentVNode("v-if", true),
                _ctx.safeAreaInsetBottom ? (vue.openBlock(), vue.createBlock(_component_u_safe_bottom, { key: 2 })) : vue.createCommentVNode("v-if", true)
              ],
              4
              /* STYLE */
            )
          ]),
          _: 3
          /* FORWARDED */
        }, 8, ["show", "customStyle", "mode", "duration", "onAfterEnter", "onClick"])
      ],
      2
      /* CLASS */
    );
  }
  const __easycom_2$2 = /* @__PURE__ */ _export_sfc(_sfc_main$1c, [["render", _sfc_render$1b], ["__scopeId", "data-v-05c24e9b"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-popup/u-popup.vue"]]);
  const props$j = defineMixin({
    props: {
      // 是否展示modal
      show: {
        type: Boolean,
        default: () => props$C.modal.show
      },
      // 标题
      title: {
        type: [String],
        default: () => props$C.modal.title
      },
      // 弹窗内容
      content: {
        type: String,
        default: () => props$C.modal.content
      },
      // 确认文案
      confirmText: {
        type: String,
        default: () => props$C.modal.confirmText
      },
      // 取消文案
      cancelText: {
        type: String,
        default: () => props$C.modal.cancelText
      },
      // 是否显示确认按钮
      showConfirmButton: {
        type: Boolean,
        default: () => props$C.modal.showConfirmButton
      },
      // 是否显示取消按钮
      showCancelButton: {
        type: Boolean,
        default: () => props$C.modal.showCancelButton
      },
      // 确认按钮颜色
      confirmColor: {
        type: String,
        default: () => props$C.modal.confirmColor
      },
      // 取消文字颜色
      cancelColor: {
        type: String,
        default: () => props$C.modal.cancelColor
      },
      // 对调确认和取消的位置
      buttonReverse: {
        type: Boolean,
        default: () => props$C.modal.buttonReverse
      },
      // 是否开启缩放效果
      zoom: {
        type: Boolean,
        default: () => props$C.modal.zoom
      },
      // 是否异步关闭，只对确定按钮有效
      asyncClose: {
        type: Boolean,
        default: () => props$C.modal.asyncClose
      },
      // 是否允许点击遮罩关闭modal
      closeOnClickOverlay: {
        type: Boolean,
        default: () => props$C.modal.closeOnClickOverlay
      },
      // 给一个负的margin-top，往上偏移，避免和键盘重合的情况
      negativeTop: {
        type: [String, Number],
        default: () => props$C.modal.negativeTop
      },
      // modal宽度，不支持百分比，可以数值，px，rpx单位
      width: {
        type: [String, Number],
        default: () => props$C.modal.width
      },
      // 确认按钮的样式，circle-圆形，square-方形，如设置，将不会显示取消按钮
      confirmButtonShape: {
        type: String,
        default: () => props$C.modal.confirmButtonShape
      },
      // 文案对齐方式
      contentTextAlign: {
        type: String,
        default: () => props$C.modal.contentTextAlign
      }
    }
  });
  const _sfc_main$1b = {
    name: "u-modal",
    mixins: [mpMixin, mixin, props$j],
    data() {
      return {
        loading: false
      };
    },
    watch: {
      show(n) {
        if (n && this.loading)
          this.loading = false;
      }
    },
    emits: ["confirm", "cancel", "close", "update:show"],
    methods: {
      addUnit,
      // 点击确定按钮
      confirmHandler() {
        if (this.asyncClose) {
          this.loading = true;
        } else {
          this.$emit("update:show", false);
        }
        this.$emit("confirm");
      },
      // 点击取消按钮
      cancelHandler() {
        this.$emit("update:show", false);
        this.$emit("cancel");
      },
      // 点击遮罩
      // 从原理上来说，modal的遮罩点击，并不是真的点击到了遮罩
      // 因为modal依赖于popup的中部弹窗类型，中部弹窗比较特殊，虽有然遮罩，但是为了让弹窗内容能flex居中
      // 多了一个透明的遮罩，此透明的遮罩会覆盖在灰色的遮罩上，所以实际上是点击不到灰色遮罩的，popup内部在
      // 透明遮罩的子元素做了.stop处理，所以点击内容区，也不会导致误触发
      clickHandler() {
        if (this.closeOnClickOverlay) {
          this.$emit("update:show", false);
          this.$emit("close");
        }
      }
    }
  };
  function _sfc_render$1a(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_line = resolveEasycom(vue.resolveDynamicComponent("u-line"), __easycom_0$7);
    const _component_u_loading_icon = resolveEasycom(vue.resolveDynamicComponent("u-loading-icon"), __easycom_1$6);
    const _component_u_popup = resolveEasycom(vue.resolveDynamicComponent("u-popup"), __easycom_2$2);
    return vue.openBlock(), vue.createBlock(_component_u_popup, {
      mode: "center",
      zoom: _ctx.zoom,
      show: _ctx.show,
      class: vue.normalizeClass([_ctx.customClass]),
      customStyle: {
        borderRadius: "6px",
        overflow: "hidden",
        marginTop: `-${$options.addUnit(_ctx.negativeTop)}`
      },
      closeOnClickOverlay: _ctx.closeOnClickOverlay,
      safeAreaInsetBottom: false,
      duration: 400,
      onClick: $options.clickHandler
    }, {
      default: vue.withCtx(() => [
        vue.createElementVNode(
          "view",
          {
            class: "u-modal",
            style: vue.normalizeStyle({
              width: $options.addUnit(_ctx.width)
            })
          },
          [
            _ctx.title ? (vue.openBlock(), vue.createElementBlock(
              "view",
              {
                key: 0,
                class: "u-modal__title"
              },
              vue.toDisplayString(_ctx.title),
              1
              /* TEXT */
            )) : vue.createCommentVNode("v-if", true),
            vue.createElementVNode(
              "view",
              {
                class: "u-modal__content",
                style: vue.normalizeStyle({
                  paddingTop: `${_ctx.title ? 12 : 25}px`
                })
              },
              [
                vue.renderSlot(_ctx.$slots, "default", {}, () => [
                  vue.createElementVNode(
                    "text",
                    {
                      class: "u-modal__content__text",
                      style: vue.normalizeStyle({ textAlign: _ctx.contentTextAlign })
                    },
                    vue.toDisplayString(_ctx.content),
                    5
                    /* TEXT, STYLE */
                  )
                ], true)
              ],
              4
              /* STYLE */
            ),
            _ctx.$slots.confirmButton ? (vue.openBlock(), vue.createElementBlock("view", {
              key: 1,
              class: "u-modal__button-group--confirm-button"
            }, [
              vue.renderSlot(_ctx.$slots, "confirmButton", {}, void 0, true)
            ])) : (vue.openBlock(), vue.createElementBlock(
              vue.Fragment,
              { key: 2 },
              [
                vue.createVNode(_component_u_line),
                vue.createElementVNode(
                  "view",
                  {
                    class: "u-modal__button-group",
                    style: vue.normalizeStyle({
                      flexDirection: _ctx.buttonReverse ? "row-reverse" : "row"
                    })
                  },
                  [
                    _ctx.showCancelButton ? (vue.openBlock(), vue.createElementBlock(
                      "view",
                      {
                        key: 0,
                        class: vue.normalizeClass(["u-modal__button-group__wrapper u-modal__button-group__wrapper--cancel", [_ctx.showCancelButton && !_ctx.showConfirmButton && "u-modal__button-group__wrapper--only-cancel"]]),
                        "hover-stay-time": 150,
                        "hover-class": "u-modal__button-group__wrapper--hover",
                        onClick: _cache[0] || (_cache[0] = (...args) => $options.cancelHandler && $options.cancelHandler(...args))
                      },
                      [
                        vue.createElementVNode(
                          "text",
                          {
                            class: "u-modal__button-group__wrapper__text",
                            style: vue.normalizeStyle({
                              color: _ctx.cancelColor
                            })
                          },
                          vue.toDisplayString(_ctx.cancelText),
                          5
                          /* TEXT, STYLE */
                        )
                      ],
                      2
                      /* CLASS */
                    )) : vue.createCommentVNode("v-if", true),
                    _ctx.showConfirmButton && _ctx.showCancelButton ? (vue.openBlock(), vue.createBlock(_component_u_line, {
                      key: 1,
                      direction: "column"
                    })) : vue.createCommentVNode("v-if", true),
                    _ctx.showConfirmButton ? (vue.openBlock(), vue.createElementBlock(
                      "view",
                      {
                        key: 2,
                        class: vue.normalizeClass(["u-modal__button-group__wrapper u-modal__button-group__wrapper--confirm", [!_ctx.showCancelButton && _ctx.showConfirmButton && "u-modal__button-group__wrapper--only-confirm"]]),
                        "hover-stay-time": 150,
                        "hover-class": "u-modal__button-group__wrapper--hover",
                        onClick: _cache[1] || (_cache[1] = (...args) => $options.confirmHandler && $options.confirmHandler(...args))
                      },
                      [
                        $data.loading ? (vue.openBlock(), vue.createBlock(_component_u_loading_icon, { key: 0 })) : (vue.openBlock(), vue.createElementBlock(
                          "text",
                          {
                            key: 1,
                            class: "u-modal__button-group__wrapper__text",
                            style: vue.normalizeStyle({
                              color: _ctx.confirmColor
                            })
                          },
                          vue.toDisplayString(_ctx.confirmText),
                          5
                          /* TEXT, STYLE */
                        ))
                      ],
                      2
                      /* CLASS */
                    )) : vue.createCommentVNode("v-if", true)
                  ],
                  4
                  /* STYLE */
                )
              ],
              64
              /* STABLE_FRAGMENT */
            ))
          ],
          4
          /* STYLE */
        )
      ]),
      _: 3
      /* FORWARDED */
    }, 8, ["zoom", "show", "class", "customStyle", "closeOnClickOverlay", "onClick"]);
  }
  const __easycom_4$3 = /* @__PURE__ */ _export_sfc(_sfc_main$1b, [["render", _sfc_render$1a], ["__scopeId", "data-v-f667648f"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-modal/u-modal.vue"]]);
  var define_import_meta_env_default = { VITE_CJS_IGNORE_WARNING: "true", VITE_ROOT_DIR: "C:/Users/25576/Desktop/code/ds-move", VITE_USER_NODE_ENV: "development", BASE_URL: "/", MODE: "development", DEV: true, PROD: false, SSR: false };
  const systemInfo = uni.getSystemInfoSync();
  formatAppLog("log", "at config/index.js:11", "系统信息", systemInfo);
  formatAppLog("log", "at config/index.js:12", define_import_meta_env_default);
  const baseUrlList = {
    // 开发环境
    dev: "https://olkll1wkwt4x.ngrok.xiaomiqiu123.top/ds-service",
    //福生
    // dev: 'http://192.168.121.15:7999/ds-service',//鸿鑫
    // 测试环境
    test: "https://iotst-tob.leelen.net",
    // 预生产环境
    preview: "https://iotpre.leelen.net",
    // 主线测试
    pre: "https://iottest.leelen.net",
    // 生产环境
    pro: "https://iot.leelen.com"
  };
  const BASE_URL = baseUrlList["dev"];
  formatAppLog("log", "at config/index.js:41", `BASE_URL`, BASE_URL);
  const _sfc_main$1a = {
    __name: "UploadAvatar",
    props: {
      url: {
        type: String,
        default: ""
      },
      size: {
        type: String,
        default: "60"
      },
      shape: {
        type: String,
        default: "circle"
      }
    },
    emits: "upload",
    setup(__props, { expose: __expose, emit: __emit }) {
      __expose();
      const emit = __emit;
      const props2 = __props;
      const state = vue.reactive({
        show: false,
        url: "",
        actList: [{
          name: "从相册选择",
          key: "0"
        }, {
          name: "拍照",
          key: "1"
        }]
      });
      const openImagePicker = () => {
        uni.chooseImage({
          count: 1,
          // 默认选择一张图片
          success: function(res) {
            const tempFilePaths = res.tempFilePaths;
            formatAppLog("log", "at components/UploadAvatar.vue:44", "选择的图片路径：", res, tempFilePaths[0]);
            uni.uploadFile({
              url: BASE_URL + "/sys/common/upload/5",
              filePath: tempFilePaths[0],
              name: "file",
              success: function(res2) {
                let newData = JSON.parse(res2.data);
                if (newData.retCode === "000") {
                  state.url = tempFilePaths[0];
                  emit("upload", newData.result);
                } else {
                  wx.showToast({
                    title: newData.retMessage,
                    icon: "none"
                  });
                }
              }
            });
          },
          fail: function(err) {
            formatAppLog("log", "at components/UploadAvatar.vue:65", "打开相册失败", err);
          }
        });
      };
      const __returned__ = { emit, props: props2, state, openImagePicker, reactive: vue.reactive, get BASE_URL() {
        return BASE_URL;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$19(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_avatar = resolveEasycom(vue.resolveDynamicComponent("up-avatar"), __easycom_0$8);
    return vue.openBlock(), vue.createElementBlock("view", { class: "" }, [
      vue.createVNode(_component_up_avatar, {
        src: $setup.state.url || $props.url,
        size: $props.size,
        shape: $props.shape,
        onClick: $setup.openImagePicker
      }, null, 8, ["src", "size", "shape"])
    ]);
  }
  const UploadAvatar = /* @__PURE__ */ _export_sfc(_sfc_main$1a, [["render", _sfc_render$19], ["__file", "C:/Users/25576/Desktop/code/ds-move/components/UploadAvatar.vue"]]);
  const _sfc_main$19 = {
    __name: "index",
    setup(__props, { expose: __expose }) {
      __expose();
      const globalStore = useGlobalStore();
      const userStore = useUserStore();
      const info = vue.ref({});
      const show = vue.ref(false);
      const changePhone = () => {
        uni.navigateTo({
          url: "/pages/my/changePhone"
        });
      };
      const cellAuth = (type2) => {
        return type2 == userStore.userInfo.type;
      };
      const uploadImg = async (url2) => {
        const {
          retCode,
          retMessage
        } = await uni.Request.updateUser({
          avatar: url2
        });
        if (retCode == "000") {
          uni.showToast({
            icon: "none",
            title: retMessage
          });
        }
      };
      const logout = async () => {
        let ok = await userStore.Logout();
        if (ok) {
          show.value = false;
          globalStore.setGlobalState("selectTab", "0");
        }
      };
      onLoad(async () => {
        const {
          retCode,
          result
        } = await uni.Request.getUserDetail();
        if (retCode == "000") {
          info.value = result;
        }
      });
      const __returned__ = { globalStore, userStore, info, show, changePhone, cellAuth, uploadImg, logout, reactive: vue.reactive, ref: vue.ref, computed: vue.computed, get useUserStore() {
        return useUserStore;
      }, get useGlobalStore() {
        return useGlobalStore;
      }, get Tabbar() {
        return Tabbar;
      }, get UploadAvatar() {
        return UploadAvatar;
      }, get onLoad() {
        return onLoad;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$18(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_cell = resolveEasycom(vue.resolveDynamicComponent("up-cell"), __easycom_1$7);
    const _component_up_cell_group = resolveEasycom(vue.resolveDynamicComponent("up-cell-group"), __easycom_2$3);
    const _component_up_button = resolveEasycom(vue.resolveDynamicComponent("up-button"), __easycom_5$1);
    const _component_up_modal = resolveEasycom(vue.resolveDynamicComponent("up-modal"), __easycom_4$3);
    return vue.openBlock(), vue.createElementBlock("view", { class: "flex flex-col items-center" }, [
      vue.createElementVNode("view", { class: "absolute h-[200px] w-full bg-[#00aaff] rounded-b-[24px]" }),
      vue.createVNode($setup["UploadAvatar"], {
        class: "my-[20px]",
        onUpload: $setup.uploadImg
      }),
      vue.createVNode(_component_up_cell_group, { border: false }, {
        default: vue.withCtx(() => [
          vue.createElementVNode("view", { class: "text-[18px] font-bold pt-[20px] px-[10px]" }, " 基本信息 "),
          vue.createVNode(_component_up_cell, {
            size: "large",
            title: "姓名",
            value: $setup.info.nickName,
            border: false
          }, null, 8, ["value"]),
          vue.createVNode(_component_up_cell, {
            size: "large",
            title: "性别",
            value: $setup.info.sex && ($setup.info.sex ? "男" : "女") || "--",
            border: false
          }, null, 8, ["value"]),
          $setup.cellAuth("5") ? (vue.openBlock(), vue.createBlock(_component_up_cell, {
            key: 0,
            size: "large",
            title: "身份证号",
            value: $setup.info.idNumber,
            border: false
          }, null, 8, ["value"])) : vue.createCommentVNode("v-if", true),
          $setup.cellAuth("3") ? (vue.openBlock(), vue.createBlock(_component_up_cell, {
            key: 1,
            size: "large",
            title: "单位",
            value: $setup.info.unitName,
            border: false
          }, null, 8, ["value"])) : vue.createCommentVNode("v-if", true),
          $setup.cellAuth("3") ? (vue.openBlock(), vue.createBlock(_component_up_cell, {
            key: 2,
            size: "large",
            title: "职务",
            value: $setup.info.job ? "检察官" : "民警",
            border: false
          }, null, 8, ["value"])) : vue.createCommentVNode("v-if", true),
          vue.createVNode(_component_up_cell, {
            size: "large",
            title: "手机号",
            value: $setup.info.userPhone,
            border: false,
            isLink: "",
            onClick: $setup.changePhone
          }, null, 8, ["value"]),
          $setup.cellAuth("5") ? (vue.openBlock(), vue.createBlock(_component_up_cell, {
            key: 3,
            size: "large",
            title: "居住地点",
            value: $setup.info.address,
            border: false
          }, null, 8, ["value"])) : vue.createCommentVNode("v-if", true),
          $setup.cellAuth("5") ? (vue.openBlock(), vue.createBlock(_component_up_cell, {
            key: 4,
            size: "large",
            title: "人脸采集",
            border: false
          }, {
            value: vue.withCtx(() => [
              vue.createElementVNode(
                "view",
                { class: "text-[#00aaff]" },
                vue.toDisplayString($setup.info.faceStatus ? "已录入" : "未录入"),
                1
                /* TEXT */
              )
            ]),
            _: 1
            /* STABLE */
          })) : vue.createCommentVNode("v-if", true),
          $setup.cellAuth("5") ? (vue.openBlock(), vue.createBlock(_component_up_cell, {
            key: 5,
            size: "large",
            title: "决定机关",
            value: $setup.info.unitName,
            border: false
          }, null, 8, ["value"])) : vue.createCommentVNode("v-if", true),
          $setup.cellAuth("5") ? (vue.openBlock(), vue.createBlock(_component_up_cell, {
            key: 6,
            size: "large",
            title: "监管人",
            value: $setup.info.policeUserName || $setup.info.procuratorUserName,
            border: false
          }, null, 8, ["value"])) : vue.createCommentVNode("v-if", true),
          $setup.cellAuth("5") ? (vue.openBlock(), vue.createBlock(_component_up_cell, {
            key: 7,
            size: "large",
            title: "取保候审周期",
            value: $setup.info.awaitTrialStartTime + "-" + $setup.info.awaitTrialEndTime,
            border: false
          }, null, 8, ["value"])) : vue.createCommentVNode("v-if", true),
          $setup.cellAuth("5") ? (vue.openBlock(), vue.createBlock(_component_up_cell, {
            key: 8,
            size: "large",
            title: "活动/禁止区域",
            value: $setup.info.userPhone,
            border: false,
            isLink: ""
          }, null, 8, ["value"])) : vue.createCommentVNode("v-if", true)
        ]),
        _: 1
        /* STABLE */
      }),
      vue.createElementVNode("view", { class: "w-[300px] mt-[40px]" }, [
        vue.createVNode(_component_up_button, {
          shape: "circle",
          color: "#333",
          onClick: _cache[0] || (_cache[0] = ($event) => $setup.show = true)
        }, {
          default: vue.withCtx(() => [
            vue.createTextVNode("退出登录")
          ]),
          _: 1
          /* STABLE */
        })
      ]),
      vue.createVNode(_component_up_modal, {
        show: $setup.show,
        title: "是否退出登录",
        onCancel: _cache[1] || (_cache[1] = ($event) => $setup.show = false),
        showCancelButton: true,
        content: "",
        onConfirm: $setup.logout
      }, null, 8, ["show"]),
      vue.createVNode($setup["Tabbar"], {
        type: $setup.userStore.userInfo.type
      }, null, 8, ["type"])
    ]);
  }
  const PagesMyIndex = /* @__PURE__ */ _export_sfc(_sfc_main$19, [["render", _sfc_render$18], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/my/index.vue"]]);
  const props$i = defineMixin({
    props: {
      // 绑定的值
      modelValue: {
        type: [String, Number],
        default: () => props$C.input.value
      },
      // number-数字输入键盘，app-vue下可以输入浮点数，app-nvue和小程序平台下只能输入整数
      // idcard-身份证输入键盘，微信、支付宝、百度、QQ小程序
      // digit-带小数点的数字键盘，App的nvue页面、微信、支付宝、百度、头条、QQ小程序
      // text-文本输入键盘
      type: {
        type: String,
        default: () => props$C.input.type
      },
      // 如果 textarea 是在一个 position:fixed 的区域，需要显示指定属性 fixed 为 true，
      // 兼容性：微信小程序、百度小程序、字节跳动小程序、QQ小程序
      fixed: {
        type: Boolean,
        default: () => props$C.input.fixed
      },
      // 是否禁用输入框
      disabled: {
        type: Boolean,
        default: () => props$C.input.disabled
      },
      // 禁用状态时的背景色
      disabledColor: {
        type: String,
        default: () => props$C.input.disabledColor
      },
      // 是否显示清除控件
      clearable: {
        type: Boolean,
        default: () => props$C.input.clearable
      },
      // 是否密码类型
      password: {
        type: Boolean,
        default: () => props$C.input.password
      },
      // 最大输入长度，设置为 -1 的时候不限制最大长度
      maxlength: {
        type: [String, Number],
        default: () => props$C.input.maxlength
      },
      // 	输入框为空时的占位符
      placeholder: {
        type: String,
        default: () => props$C.input.placeholder
      },
      // 指定placeholder的样式类，注意页面或组件的style中写了scoped时，需要在类名前写/deep/
      placeholderClass: {
        type: String,
        default: () => props$C.input.placeholderClass
      },
      // 指定placeholder的样式
      placeholderStyle: {
        type: [String, Object],
        default: () => props$C.input.placeholderStyle
      },
      // 是否显示输入字数统计，只在 type ="text"或type ="textarea"时有效
      showWordLimit: {
        type: Boolean,
        default: () => props$C.input.showWordLimit
      },
      // 设置右下角按钮的文字，有效值：send|search|next|go|done，兼容性详见uni-app文档
      // https://uniapp.dcloud.io/component/input
      // https://uniapp.dcloud.io/component/textarea
      confirmType: {
        type: String,
        default: () => props$C.input.confirmType
      },
      // 点击键盘右下角按钮时是否保持键盘不收起，H5无效
      confirmHold: {
        type: Boolean,
        default: () => props$C.input.confirmHold
      },
      // focus时，点击页面的时候不收起键盘，微信小程序有效
      holdKeyboard: {
        type: Boolean,
        default: () => props$C.input.holdKeyboard
      },
      // 自动获取焦点
      // 在 H5 平台能否聚焦以及软键盘是否跟随弹出，取决于当前浏览器本身的实现。nvue 页面不支持，需使用组件的 focus()、blur() 方法控制焦点
      focus: {
        type: Boolean,
        default: () => props$C.input.focus
      },
      // 键盘收起时，是否自动失去焦点，目前仅App3.0.0+有效
      autoBlur: {
        type: Boolean,
        default: () => props$C.input.autoBlur
      },
      // 是否去掉 iOS 下的默认内边距，仅微信小程序，且type=textarea时有效
      disableDefaultPadding: {
        type: Boolean,
        default: () => props$C.input.disableDefaultPadding
      },
      // 指定focus时光标的位置
      cursor: {
        type: [String, Number],
        default: () => props$C.input.cursor
      },
      // 输入框聚焦时底部与键盘的距离
      cursorSpacing: {
        type: [String, Number],
        default: () => props$C.input.cursorSpacing
      },
      // 光标起始位置，自动聚集时有效，需与selection-end搭配使用
      selectionStart: {
        type: [String, Number],
        default: () => props$C.input.selectionStart
      },
      // 光标结束位置，自动聚集时有效，需与selection-start搭配使用
      selectionEnd: {
        type: [String, Number],
        default: () => props$C.input.selectionEnd
      },
      // 键盘弹起时，是否自动上推页面
      adjustPosition: {
        type: Boolean,
        default: () => props$C.input.adjustPosition
      },
      // 输入框内容对齐方式，可选值为：left|center|right
      inputAlign: {
        type: String,
        default: () => props$C.input.inputAlign
      },
      // 输入框字体的大小
      fontSize: {
        type: [String, Number],
        default: () => props$C.input.fontSize
      },
      // 输入框字体颜色
      color: {
        type: String,
        default: () => props$C.input.color
      },
      // 输入框前置图标
      prefixIcon: {
        type: String,
        default: () => props$C.input.prefixIcon
      },
      // 前置图标样式，对象或字符串
      prefixIconStyle: {
        type: [String, Object],
        default: () => props$C.input.prefixIconStyle
      },
      // 输入框后置图标
      suffixIcon: {
        type: String,
        default: () => props$C.input.suffixIcon
      },
      // 后置图标样式，对象或字符串
      suffixIconStyle: {
        type: [String, Object],
        default: () => props$C.input.suffixIconStyle
      },
      // 边框类型，surround-四周边框，bottom-底部边框，none-无边框
      border: {
        type: String,
        default: () => props$C.input.border
      },
      // 是否只读，与disabled不同之处在于disabled会置灰组件，而readonly则不会
      readonly: {
        type: Boolean,
        default: () => props$C.input.readonly
      },
      // 输入框形状，circle-圆形，square-方形
      shape: {
        type: String,
        default: () => props$C.input.shape
      },
      // 用于处理或者过滤输入框内容的方法
      formatter: {
        type: [Function, null],
        default: () => props$C.input.formatter
      },
      // 是否忽略组件内对文本合成系统事件的处理
      ignoreCompositionEvent: {
        type: Boolean,
        default: true
      }
    }
  });
  let timeout = null;
  function debounce(func2, wait = 500, immediate = false) {
    if (timeout !== null)
      clearTimeout(timeout);
    if (immediate) {
      const callNow = !timeout;
      timeout = setTimeout(() => {
        timeout = null;
      }, wait);
      if (callNow)
        typeof func2 === "function" && func2();
    } else {
      timeout = setTimeout(() => {
        typeof func2 === "function" && func2();
      }, wait);
    }
  }
  const _sfc_main$18 = {
    name: "u-input",
    mixins: [mpMixin, mixin, props$i],
    data() {
      return {
        // 清除操作
        clearInput: false,
        // 输入框的值
        innerValue: "",
        // 是否处于获得焦点状态
        focused: false,
        // value是否第一次变化，在watch中，由于加入immediate属性，会在第一次触发，此时不应该认为value发生了变化
        firstChange: true,
        // value绑定值的变化是由内部还是外部引起的
        changeFromInner: false,
        // 过滤处理方法
        innerFormatter: (value2) => value2
      };
    },
    created() {
      if (this.formatter) {
        this.innerFormatter = this.formatter;
      }
    },
    watch: {
      modelValue: {
        immediate: true,
        handler(newVal, oldVal) {
          if (this.changeFromInner || this.innerValue === newVal) {
            this.changeFromInner = false;
            return;
          }
          this.innerValue = newVal;
          if (this.firstChange === false && this.changeFromInner === false) {
            this.valueChange(this.innerValue, true);
          } else {
            if (!this.firstChange)
              formValidate(this, "change");
          }
          this.firstChange = false;
          this.changeFromInner = false;
        }
      }
    },
    computed: {
      // 是否显示清除控件
      isShowClear() {
        const { clearable, readonly, focused, innerValue } = this;
        return !!clearable && !readonly && !!focused && innerValue !== "";
      },
      // 组件的类名
      inputClass() {
        let classes = [], { border, disabled, shape } = this;
        border === "surround" && (classes = classes.concat(["u-border", "u-input--radius"]));
        classes.push(`u-input--${shape}`);
        border === "bottom" && (classes = classes.concat([
          "u-border-bottom",
          "u-input--no-radius"
        ]));
        return classes.join(" ");
      },
      // 组件的样式
      wrapperStyle() {
        const style = {};
        if (this.disabled) {
          style.backgroundColor = this.disabledColor;
        }
        if (this.border === "none") {
          style.padding = "0";
        } else {
          style.paddingTop = "6px";
          style.paddingBottom = "6px";
          style.paddingLeft = "9px";
          style.paddingRight = "9px";
        }
        return deepMerge$2(style, addStyle(this.customStyle));
      },
      // 输入框的样式
      inputStyle() {
        const style = {
          color: this.color,
          fontSize: addUnit(this.fontSize),
          textAlign: this.inputAlign
        };
        return style;
      }
    },
    emits: ["update:modelValue", "focus", "blur", "change", "confirm", "clear", "keyboardheightchange", "nicknamereview"],
    methods: {
      // 在微信小程序中，不支持将函数当做props参数，故只能通过ref形式调用
      setFormatter(e) {
        this.innerFormatter = e;
      },
      // 当键盘输入时，触发input事件
      onInput(e) {
        let { value: value2 = "" } = e.detail || {};
        this.innerValue = value2;
        this.$nextTick(() => {
          let formatValue = this.innerFormatter(value2);
          this.innerValue = formatValue;
          this.valueChange(formatValue);
        });
      },
      // 输入框失去焦点时触发
      onBlur(event) {
        this.$emit("blur", event.detail.value);
        sleep(150).then(() => {
          this.focused = false;
        });
        formValidate(this, "blur");
      },
      // 输入框聚焦时触发
      onFocus(event) {
        this.focused = true;
        this.$emit("focus");
      },
      doFocus() {
        this.$refs["input-native"].focus();
      },
      doBlur() {
        this.$refs["input-native"].blur();
      },
      // 点击完成按钮时触发
      onConfirm(event) {
        this.$emit("confirm", this.innerValue);
      },
      // 键盘高度发生变化的时候触发此事件
      // 兼容性：微信小程序2.7.0+、App 3.1.0+
      onkeyboardheightchange(event) {
        this.$emit("keyboardheightchange", event);
      },
      onnicknamereview(event) {
        this.$emit("nicknamereview", event);
      },
      // 内容发生变化，进行处理
      valueChange(value2, isOut = false) {
        if (this.clearInput) {
          this.innerValue = "";
          this.clearInput = false;
        }
        this.$nextTick(() => {
          if (!isOut || this.clearInput) {
            this.changeFromInner = true;
            this.$emit("change", value2);
            this.$emit("update:modelValue", value2);
          }
          formValidate(this, "change");
        });
      },
      // 点击清除控件
      onClear() {
        this.clearInput = true;
        this.innerValue = "";
        this.$nextTick(() => {
          this.valueChange("");
          this.$emit("clear");
        });
      },
      /**
       * 在安卓nvue上，事件无法冒泡
       * 在某些时间，我们希望监听u-from-item的点击事件，此时会导致点击u-form-item内的u-input后
       * 无法触发u-form-item的点击事件，这里通过手动调用u-form-item的方法进行触发
       */
      clickHandler() {
        if (this.disabled || this.readonly) {
          uni.hideKeyboard();
        }
      }
    }
  };
  function _sfc_render$17(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    return vue.openBlock(), vue.createElementBlock(
      "view",
      {
        class: vue.normalizeClass(["u-input", $options.inputClass]),
        style: vue.normalizeStyle([$options.wrapperStyle])
      },
      [
        vue.createElementVNode("view", { class: "u-input__content" }, [
          _ctx.prefixIcon || _ctx.$slots.prefix ? (vue.openBlock(), vue.createElementBlock("view", {
            key: 0,
            class: "u-input__content__prefix-icon"
          }, [
            vue.renderSlot(_ctx.$slots, "prefix", {}, () => [
              vue.createVNode(_component_u_icon, {
                name: _ctx.prefixIcon,
                size: "18",
                customStyle: _ctx.prefixIconStyle
              }, null, 8, ["name", "customStyle"])
            ], true)
          ])) : vue.createCommentVNode("v-if", true),
          vue.createElementVNode("view", {
            class: "u-input__content__field-wrapper",
            onClick: _cache[6] || (_cache[6] = (...args) => $options.clickHandler && $options.clickHandler(...args))
          }, [
            vue.createCommentVNode(" 根据uni-app的input组件文档，H5和APP中只要声明了password参数(无论true还是false)，type均失效，此时\r\n					为了防止type=number时，又存在password属性，type无效，此时需要设置password为undefined\r\n				 "),
            vue.createElementVNode("input", {
              ref: "input-native",
              class: "u-input__content__field-wrapper__field",
              inputmode: _ctx.disabled || _ctx.readonly ? "none" : "",
              style: vue.normalizeStyle([$options.inputStyle]),
              type: _ctx.type,
              focus: _ctx.focus,
              cursor: _ctx.cursor,
              value: $data.innerValue,
              "auto-blur": _ctx.autoBlur,
              disabled: _ctx.disabled || _ctx.readonly,
              maxlength: _ctx.maxlength,
              placeholder: _ctx.placeholder,
              "placeholder-style": _ctx.placeholderStyle,
              "placeholder-class": _ctx.placeholderClass,
              "confirm-type": _ctx.confirmType,
              "confirm-hold": _ctx.confirmHold,
              "hold-keyboard": _ctx.holdKeyboard,
              "cursor-spacing": _ctx.cursorSpacing,
              "adjust-position": _ctx.adjustPosition,
              "selection-end": _ctx.selectionEnd,
              "selection-start": _ctx.selectionStart,
              password: _ctx.password || _ctx.type === "password" || false,
              ignoreCompositionEvent: _ctx.ignoreCompositionEvent,
              onInput: _cache[0] || (_cache[0] = (...args) => $options.onInput && $options.onInput(...args)),
              onBlur: _cache[1] || (_cache[1] = (...args) => $options.onBlur && $options.onBlur(...args)),
              onFocus: _cache[2] || (_cache[2] = (...args) => $options.onFocus && $options.onFocus(...args)),
              onConfirm: _cache[3] || (_cache[3] = (...args) => $options.onConfirm && $options.onConfirm(...args)),
              onKeyboardheightchange: _cache[4] || (_cache[4] = (...args) => $options.onkeyboardheightchange && $options.onkeyboardheightchange(...args)),
              onNicknamereview: _cache[5] || (_cache[5] = (...args) => $options.onnicknamereview && $options.onnicknamereview(...args))
            }, null, 44, ["inputmode", "type", "focus", "cursor", "value", "auto-blur", "disabled", "maxlength", "placeholder", "placeholder-style", "placeholder-class", "confirm-type", "confirm-hold", "hold-keyboard", "cursor-spacing", "adjust-position", "selection-end", "selection-start", "password", "ignoreCompositionEvent"])
          ]),
          $options.isShowClear ? (vue.openBlock(), vue.createElementBlock("view", {
            key: 1,
            class: "u-input__content__clear",
            onClick: _cache[7] || (_cache[7] = (...args) => $options.onClear && $options.onClear(...args))
          }, [
            vue.createVNode(_component_u_icon, {
              name: "close",
              size: "11",
              color: "#ffffff",
              customStyle: "line-height: 12px"
            })
          ])) : vue.createCommentVNode("v-if", true),
          _ctx.suffixIcon || _ctx.$slots.suffix ? (vue.openBlock(), vue.createElementBlock("view", {
            key: 2,
            class: "u-input__content__subfix-icon"
          }, [
            vue.renderSlot(_ctx.$slots, "suffix", {}, () => [
              vue.createVNode(_component_u_icon, {
                name: _ctx.suffixIcon,
                size: "18",
                customStyle: _ctx.suffixIconStyle
              }, null, 8, ["name", "customStyle"])
            ], true)
          ])) : vue.createCommentVNode("v-if", true)
        ])
      ],
      6
      /* CLASS, STYLE */
    );
  }
  const __easycom_0$4 = /* @__PURE__ */ _export_sfc(_sfc_main$18, [["render", _sfc_render$17], ["__scopeId", "data-v-df79975b"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-input/u-input.vue"]]);
  const props$h = defineMixin({
    props: {
      // input的label提示语
      label: {
        type: String,
        default: () => props$C.formItem.label
      },
      // 绑定的值
      prop: {
        type: String,
        default: () => props$C.formItem.prop
      },
      // 绑定的规则
      rules: {
        type: Array,
        default: () => props$C.formItem.rules
      },
      // 是否显示表单域的下划线边框
      borderBottom: {
        type: [String, Boolean],
        default: () => props$C.formItem.borderBottom
      },
      // label的位置，left-左边，top-上边
      labelPosition: {
        type: String,
        default: () => props$C.formItem.labelPosition
      },
      // label的宽度，单位px
      labelWidth: {
        type: [String, Number],
        default: () => props$C.formItem.labelWidth
      },
      // 右侧图标
      rightIcon: {
        type: String,
        default: () => props$C.formItem.rightIcon
      },
      // 左侧图标
      leftIcon: {
        type: String,
        default: () => props$C.formItem.leftIcon
      },
      // 是否显示左边的必填星号，只作显示用，具体校验必填的逻辑，请在rules中配置
      required: {
        type: Boolean,
        default: () => props$C.formItem.required
      },
      leftIconStyle: {
        type: [String, Object],
        default: () => props$C.formItem.leftIconStyle
      }
    }
  });
  const _sfc_main$17 = {
    name: "u-form-item",
    mixins: [mpMixin, mixin, props$h],
    data() {
      return {
        // 错误提示语
        message: "",
        parentData: {
          // 提示文本的位置
          labelPosition: "left",
          // 提示文本对齐方式
          labelAlign: "left",
          // 提示文本的样式
          labelStyle: {},
          // 提示文本的宽度
          labelWidth: 45,
          // 错误提示方式
          errorType: "message"
        },
        color,
        itemRules: []
      };
    },
    // 组件创建完成时，将当前实例保存到u-form中
    computed: {
      propsLine() {
        return props$C.line;
      }
    },
    mounted() {
      this.init();
    },
    emits: ["click"],
    watch: {
      // 监听规则的变化
      rules: {
        immediate: true,
        handler(n) {
          this.setRules(n);
        }
      }
    },
    methods: {
      addStyle,
      addUnit,
      init() {
        this.updateParentData();
        if (!this.parent) {
          error("u-form-item需要结合u-form组件使用");
        }
      },
      // 手动设置校验的规则，如果规则中有函数的话，微信小程序中会过滤掉，所以只能手动调用设置规则
      setRules(rules2) {
        if (rules2.length === 0) {
          this.itemRules = [];
          return;
        }
        this.itemRules = rules2;
      },
      // 获取父组件的参数
      updateParentData() {
        this.getParentData("u-form");
      },
      // 移除u-form-item的校验结果
      clearValidate() {
        this.message = null;
      },
      // 清空当前的组件的校验结果，并重置为初始值
      resetField() {
        const value2 = getProperty(this.parent.originalModel, this.prop);
        setProperty(this.parent.model, this.prop, value2);
        this.message = null;
      },
      // 点击组件
      clickHandler() {
        this.$emit("click");
      }
    }
  };
  function _sfc_render$16(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    const _component_u_line = resolveEasycom(vue.resolveDynamicComponent("u-line"), __easycom_0$7);
    return vue.openBlock(), vue.createElementBlock(
      "view",
      {
        class: vue.normalizeClass(["u-form-item", { "u-form-item--error": !!$data.message && $data.parentData.errorType === "message" }])
      },
      [
        vue.createElementVNode(
          "view",
          {
            class: "u-form-item__body",
            onClick: _cache[0] || (_cache[0] = (...args) => $options.clickHandler && $options.clickHandler(...args)),
            style: vue.normalizeStyle([$options.addStyle(_ctx.customStyle), {
              flexDirection: (_ctx.labelPosition || $data.parentData.labelPosition) === "left" ? "row" : "column"
            }])
          },
          [
            vue.createCommentVNode(' 微信小程序中，将一个参数设置空字符串，结果会变成字符串"true" '),
            vue.renderSlot(_ctx.$slots, "label", {}, () => [
              vue.createCommentVNode(" {{required}} "),
              _ctx.required || _ctx.leftIcon || _ctx.label ? (vue.openBlock(), vue.createElementBlock(
                "view",
                {
                  key: 0,
                  class: "u-form-item__body__left",
                  style: vue.normalizeStyle({
                    width: $options.addUnit(_ctx.labelWidth || $data.parentData.labelWidth),
                    marginBottom: $data.parentData.labelPosition === "left" ? 0 : "5px"
                  })
                },
                [
                  vue.createCommentVNode(" 为了块对齐 "),
                  vue.createElementVNode("view", { class: "u-form-item__body__left__content" }, [
                    vue.createCommentVNode(" nvue不支持伪元素before "),
                    _ctx.required ? (vue.openBlock(), vue.createElementBlock("text", {
                      key: 0,
                      class: "u-form-item__body__left__content__required"
                    }, "*")) : vue.createCommentVNode("v-if", true),
                    _ctx.leftIcon ? (vue.openBlock(), vue.createElementBlock("view", {
                      key: 1,
                      class: "u-form-item__body__left__content__icon"
                    }, [
                      vue.createVNode(_component_u_icon, {
                        name: _ctx.leftIcon,
                        "custom-style": _ctx.leftIconStyle
                      }, null, 8, ["name", "custom-style"])
                    ])) : vue.createCommentVNode("v-if", true),
                    vue.createElementVNode(
                      "text",
                      {
                        class: "u-form-item__body__left__content__label",
                        style: vue.normalizeStyle([$data.parentData.labelStyle, {
                          justifyContent: $data.parentData.labelAlign === "left" ? "flex-start" : $data.parentData.labelAlign === "center" ? "center" : "flex-end"
                        }])
                      },
                      vue.toDisplayString(_ctx.label),
                      5
                      /* TEXT, STYLE */
                    )
                  ])
                ],
                4
                /* STYLE */
              )) : vue.createCommentVNode("v-if", true)
            ], true),
            vue.createElementVNode("view", { class: "u-form-item__body__right" }, [
              vue.createElementVNode("view", { class: "u-form-item__body__right__content" }, [
                vue.createElementVNode("view", { class: "u-form-item__body__right__content__slot" }, [
                  vue.renderSlot(_ctx.$slots, "default", {}, void 0, true)
                ]),
                _ctx.$slots.right ? (vue.openBlock(), vue.createElementBlock("view", {
                  key: 0,
                  class: "item__body__right__content__icon"
                }, [
                  vue.renderSlot(_ctx.$slots, "right", {}, void 0, true)
                ])) : vue.createCommentVNode("v-if", true)
              ])
            ])
          ],
          4
          /* STYLE */
        ),
        vue.renderSlot(_ctx.$slots, "error", {}, () => [
          !!$data.message && $data.parentData.errorType === "message" ? (vue.openBlock(), vue.createElementBlock(
            "text",
            {
              key: 0,
              class: "u-form-item__body__right__message",
              style: vue.normalizeStyle({
                marginLeft: $options.addUnit($data.parentData.labelPosition === "top" ? 0 : _ctx.labelWidth || $data.parentData.labelWidth)
              })
            },
            vue.toDisplayString($data.message),
            5
            /* TEXT, STYLE */
          )) : vue.createCommentVNode("v-if", true)
        ], true),
        _ctx.borderBottom ? (vue.openBlock(), vue.createBlock(_component_u_line, {
          key: 0,
          color: $data.message && $data.parentData.errorType === "border-bottom" ? $data.color.error : $options.propsLine.color,
          customStyle: `margin-top: ${$data.message && $data.parentData.errorType === "message" ? "5px" : 0}`
        }, null, 8, ["color", "customStyle"])) : vue.createCommentVNode("v-if", true)
      ],
      2
      /* CLASS */
    );
  }
  const __easycom_1$5 = /* @__PURE__ */ _export_sfc(_sfc_main$17, [["render", _sfc_render$16], ["__scopeId", "data-v-42bac3de"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-form-item/u-form-item.vue"]]);
  const props$g = defineMixin({
    props: {
      // 倒计时总秒数
      seconds: {
        type: [String, Number],
        default: () => props$C.code.seconds
      },
      // 尚未开始时提示
      startText: {
        type: String,
        default: () => props$C.code.startText
      },
      // 正在倒计时中的提示
      changeText: {
        type: String,
        default: () => props$C.code.changeText
      },
      // 倒计时结束时的提示
      endText: {
        type: String,
        default: () => props$C.code.endText
      },
      // 是否在H5刷新或各端返回再进入时继续倒计时
      keepRunning: {
        type: Boolean,
        default: () => props$C.code.keepRunning
      },
      // 为了区分多个页面，或者一个页面多个倒计时组件本地存储的继续倒计时变了
      uniqueKey: {
        type: String,
        default: () => props$C.code.uniqueKey
      }
    }
  });
  const _sfc_main$16 = {
    name: "u-code",
    mixins: [mpMixin, mixin, props$g],
    data() {
      return {
        secNum: this.seconds,
        timer: null,
        canGetCode: true
        // 是否可以执行验证码操作
      };
    },
    mounted() {
      this.checkKeepRunning();
    },
    watch: {
      seconds: {
        immediate: true,
        handler(n) {
          this.secNum = n;
        }
      }
    },
    emits: ["start", "end", "change"],
    methods: {
      checkKeepRunning() {
        let lastTimestamp = Number(uni.getStorageSync(this.uniqueKey + "_$uCountDownTimestamp"));
        if (!lastTimestamp)
          return this.changeEvent(this.startText);
        let nowTimestamp = Math.floor(+/* @__PURE__ */ new Date() / 1e3);
        if (this.keepRunning && lastTimestamp && lastTimestamp > nowTimestamp) {
          this.secNum = lastTimestamp - nowTimestamp;
          uni.removeStorageSync(this.uniqueKey + "_$uCountDownTimestamp");
          this.start();
        } else {
          this.changeEvent(this.startText);
        }
      },
      // 开始倒计时
      start() {
        if (this.timer) {
          clearInterval(this.timer);
          this.timer = null;
        }
        this.$emit("start");
        this.canGetCode = false;
        this.changeEvent(this.changeText.replace(/x|X/, this.secNum));
        this.timer = setInterval(() => {
          if (--this.secNum) {
            this.changeEvent(this.changeText.replace(/x|X/, this.secNum));
          } else {
            clearInterval(this.timer);
            this.timer = null;
            this.changeEvent(this.endText);
            this.secNum = this.seconds;
            this.$emit("end");
            this.canGetCode = true;
          }
        }, 1e3);
        this.setTimeToStorage();
      },
      // 重置，可以让用户再次获取验证码
      reset() {
        this.canGetCode = true;
        clearInterval(this.timer);
        this.secNum = this.seconds;
        this.changeEvent(this.endText);
      },
      changeEvent(text) {
        this.$emit("change", text);
      },
      // 保存时间戳，为了防止倒计时尚未结束，H5刷新或者各端的右上角返回上一页再进来
      setTimeToStorage() {
        if (!this.keepRunning || !this.timer)
          return;
        if (this.secNum > 0 && this.secNum <= this.seconds) {
          let nowTimestamp = Math.floor(+/* @__PURE__ */ new Date() / 1e3);
          uni.setStorage({
            key: this.uniqueKey + "_$uCountDownTimestamp",
            data: nowTimestamp + Number(this.secNum)
          });
        }
      }
    },
    // 组件销毁的时候，清除定时器，否则定时器会继续存在，系统不会自动清除
    beforeUnmount() {
      this.setTimeToStorage();
      clearTimeout(this.timer);
      this.timer = null;
    }
  };
  function _sfc_render$15(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock("view", { class: "u-code" }, [
      vue.createCommentVNode(" 此组件功能由js完成，无需写html逻辑 ")
    ]);
  }
  const __easycom_2$1 = /* @__PURE__ */ _export_sfc(_sfc_main$16, [["render", _sfc_render$15], ["__scopeId", "data-v-8783e3d0"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-code/u-code.vue"]]);
  const props$f = defineMixin({
    props: {
      // 当前form的需要验证字段的集合
      model: {
        type: Object,
        default: () => props$C.form.model
      },
      // 验证规则
      rules: {
        type: [Object, Function, Array],
        default: () => props$C.form.rules
      },
      // 有错误时的提示方式，message-提示信息，toast-进行toast提示
      // border-bottom-下边框呈现红色，none-无提示
      errorType: {
        type: String,
        default: () => props$C.form.errorType
      },
      // 是否显示表单域的下划线边框
      borderBottom: {
        type: Boolean,
        default: () => props$C.form.borderBottom
      },
      // label的位置，left-左边，top-上边
      labelPosition: {
        type: String,
        default: () => props$C.form.labelPosition
      },
      // label的宽度，单位px
      labelWidth: {
        type: [String, Number],
        default: () => props$C.form.labelWidth
      },
      // lable字体的对齐方式
      labelAlign: {
        type: String,
        default: () => props$C.form.labelAlign
      },
      // lable的样式，对象形式
      labelStyle: {
        type: Object,
        default: () => props$C.form.labelStyle
      }
    }
  });
  var define_process_env_default = {};
  const formatRegExp = /%[sdj%]/g;
  let warning = function warning2() {
  };
  if (typeof process !== "undefined" && define_process_env_default && true && typeof window !== "undefined" && typeof document !== "undefined") {
    warning = function warning3(type2, errors) {
      if (typeof console !== "undefined" && console.warn) {
        if (errors.every((e) => typeof e === "string")) {
          formatAppLog("warn", "at uni_modules/uview-plus/libs/util/async-validator.js:28", type2, errors);
        }
      }
    };
  }
  function convertFieldsError(errors) {
    if (!errors || !errors.length)
      return null;
    const fields = {};
    errors.forEach((error2) => {
      const { field } = error2;
      fields[field] = fields[field] || [];
      fields[field].push(error2);
    });
    return fields;
  }
  function format() {
    for (var _len = arguments.length, args = new Array(_len), _key = 0; _key < _len; _key++) {
      args[_key] = arguments[_key];
    }
    let i = 1;
    const f = args[0];
    const len = args.length;
    if (typeof f === "function") {
      return f.apply(null, args.slice(1));
    }
    if (typeof f === "string") {
      let str = String(f).replace(formatRegExp, (x) => {
        if (x === "%%") {
          return "%";
        }
        if (i >= len) {
          return x;
        }
        switch (x) {
          case "%s":
            return String(args[i++]);
          case "%d":
            return Number(args[i++]);
          case "%j":
            try {
              return JSON.stringify(args[i++]);
            } catch (_) {
              return "[Circular]";
            }
            break;
          default:
            return x;
        }
      });
      for (let arg = args[i]; i < len; arg = args[++i]) {
        str += ` ${arg}`;
      }
      return str;
    }
    return f;
  }
  function isNativeStringType(type2) {
    return type2 === "string" || type2 === "url" || type2 === "hex" || type2 === "email" || type2 === "pattern";
  }
  function isEmptyValue(value2, type2) {
    if (value2 === void 0 || value2 === null) {
      return true;
    }
    if (type2 === "array" && Array.isArray(value2) && !value2.length) {
      return true;
    }
    if (isNativeStringType(type2) && typeof value2 === "string" && !value2) {
      return true;
    }
    return false;
  }
  function asyncParallelArray(arr, func2, callback) {
    const results = [];
    let total = 0;
    const arrLength = arr.length;
    function count(errors) {
      results.push.apply(results, errors);
      total++;
      if (total === arrLength) {
        callback(results);
      }
    }
    arr.forEach((a) => {
      func2(a, count);
    });
  }
  function asyncSerialArray(arr, func2, callback) {
    let index2 = 0;
    const arrLength = arr.length;
    function next(errors) {
      if (errors && errors.length) {
        callback(errors);
        return;
      }
      const original = index2;
      index2 += 1;
      if (original < arrLength) {
        func2(arr[original], next);
      } else {
        callback([]);
      }
    }
    next([]);
  }
  function flattenObjArr(objArr) {
    const ret = [];
    Object.keys(objArr).forEach((k) => {
      ret.push.apply(ret, objArr[k]);
    });
    return ret;
  }
  function asyncMap(objArr, option, func2, callback) {
    if (option.first) {
      const _pending = new Promise((resolve, reject) => {
        const next = function next2(errors) {
          callback(errors);
          return errors.length ? reject({
            errors,
            fields: convertFieldsError(errors)
          }) : resolve();
        };
        const flattenArr = flattenObjArr(objArr);
        asyncSerialArray(flattenArr, func2, next);
      });
      _pending.catch((e) => e);
      return _pending;
    }
    let firstFields = option.firstFields || [];
    if (firstFields === true) {
      firstFields = Object.keys(objArr);
    }
    const objArrKeys = Object.keys(objArr);
    const objArrLength = objArrKeys.length;
    let total = 0;
    const results = [];
    const pending = new Promise((resolve, reject) => {
      const next = function next2(errors) {
        results.push.apply(results, errors);
        total++;
        if (total === objArrLength) {
          callback(results);
          return results.length ? reject({
            errors: results,
            fields: convertFieldsError(results)
          }) : resolve();
        }
      };
      if (!objArrKeys.length) {
        callback(results);
        resolve();
      }
      objArrKeys.forEach((key) => {
        const arr = objArr[key];
        if (firstFields.indexOf(key) !== -1) {
          asyncSerialArray(arr, func2, next);
        } else {
          asyncParallelArray(arr, func2, next);
        }
      });
    });
    pending.catch((e) => e);
    return pending;
  }
  function complementError(rule) {
    return function(oe) {
      if (oe && oe.message) {
        oe.field = oe.field || rule.fullField;
        return oe;
      }
      return {
        message: typeof oe === "function" ? oe() : oe,
        field: oe.field || rule.fullField
      };
    };
  }
  function deepMerge$1(target, source) {
    if (source) {
      for (const s in source) {
        if (source.hasOwnProperty(s)) {
          const value2 = source[s];
          if (typeof value2 === "object" && typeof target[s] === "object") {
            target[s] = { ...target[s], ...value2 };
          } else {
            target[s] = value2;
          }
        }
      }
    }
    return target;
  }
  function required(rule, value2, source, errors, options, type2) {
    if (rule.required && (!source.hasOwnProperty(rule.field) || isEmptyValue(value2, type2 || rule.type))) {
      errors.push(format(options.messages.required, rule.fullField));
    }
  }
  function whitespace(rule, value2, source, errors, options) {
    if (/^\s+$/.test(value2) || value2 === "") {
      errors.push(format(options.messages.whitespace, rule.fullField));
    }
  }
  const pattern = {
    // http://emailregex.com/
    email: /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/,
    url: new RegExp(
      "^(?!mailto:)(?:(?:http|https|ftp)://|//)(?:\\S+(?::\\S*)?@)?(?:(?:(?:[1-9]\\d?|1\\d\\d|2[01]\\d|22[0-3])(?:\\.(?:1?\\d{1,2}|2[0-4]\\d|25[0-5])){2}(?:\\.(?:[0-9]\\d?|1\\d\\d|2[0-4]\\d|25[0-4]))|(?:(?:[a-z\\u00a1-\\uffff0-9]+-*)*[a-z\\u00a1-\\uffff0-9]+)(?:\\.(?:[a-z\\u00a1-\\uffff0-9]+-*)*[a-z\\u00a1-\\uffff0-9]+)*(?:\\.(?:[a-z\\u00a1-\\uffff]{2,})))|localhost)(?::\\d{2,5})?(?:(/|\\?|#)[^\\s]*)?$",
      "i"
    ),
    hex: /^#?([a-f0-9]{6}|[a-f0-9]{3})$/i
  };
  var types = {
    integer: function integer(value2) {
      return /^(-)?\d+$/.test(value2);
    },
    float: function float(value2) {
      return /^(-)?\d+(\.\d+)?$/.test(value2);
    },
    array: function array3(value2) {
      return Array.isArray(value2);
    },
    regexp: function regexp(value2) {
      if (value2 instanceof RegExp) {
        return true;
      }
      try {
        return !!new RegExp(value2);
      } catch (e) {
        return false;
      }
    },
    date: function date3(value2) {
      return typeof value2.getTime === "function" && typeof value2.getMonth === "function" && typeof value2.getYear === "function";
    },
    number: function number3(value2) {
      if (isNaN(value2)) {
        return false;
      }
      return typeof +value2 === "number";
    },
    object: function object3(value2) {
      return typeof value2 === "object" && !types.array(value2);
    },
    method: function method(value2) {
      return typeof value2 === "function";
    },
    email: function email2(value2) {
      return typeof value2 === "string" && !!value2.match(pattern.email) && value2.length < 255;
    },
    url: function url2(value2) {
      return typeof value2 === "string" && !!value2.match(pattern.url);
    },
    hex: function hex(value2) {
      return typeof value2 === "string" && !!value2.match(pattern.hex);
    }
  };
  function type(rule, value2, source, errors, options) {
    if (rule.required && value2 === void 0) {
      required(rule, value2, source, errors, options);
      return;
    }
    const custom = ["integer", "float", "array", "regexp", "object", "method", "email", "number", "date", "url", "hex"];
    const ruleType = rule.type;
    if (custom.indexOf(ruleType) > -1) {
      if (!types[ruleType](value2)) {
        errors.push(format(options.messages.types[ruleType], rule.fullField, rule.type));
      }
    } else if (ruleType && typeof value2 !== rule.type) {
      errors.push(format(options.messages.types[ruleType], rule.fullField, rule.type));
    }
  }
  function range(rule, value2, source, errors, options) {
    const len = typeof rule.len === "number";
    const min = typeof rule.min === "number";
    const max = typeof rule.max === "number";
    const spRegexp = /[\uD800-\uDBFF][\uDC00-\uDFFF]/g;
    let val = value2;
    let key = null;
    const num = typeof value2 === "number";
    const str = typeof value2 === "string";
    const arr = Array.isArray(value2);
    if (num) {
      key = "number";
    } else if (str) {
      key = "string";
    } else if (arr) {
      key = "array";
    }
    if (!key) {
      return false;
    }
    if (arr) {
      val = value2.length;
    }
    if (str) {
      val = value2.replace(spRegexp, "_").length;
    }
    if (len) {
      if (val !== rule.len) {
        errors.push(format(options.messages[key].len, rule.fullField, rule.len));
      }
    } else if (min && !max && val < rule.min) {
      errors.push(format(options.messages[key].min, rule.fullField, rule.min));
    } else if (max && !min && val > rule.max) {
      errors.push(format(options.messages[key].max, rule.fullField, rule.max));
    } else if (min && max && (val < rule.min || val > rule.max)) {
      errors.push(format(options.messages[key].range, rule.fullField, rule.min, rule.max));
    }
  }
  const ENUM = "enum";
  function enumerable(rule, value2, source, errors, options) {
    rule[ENUM] = Array.isArray(rule[ENUM]) ? rule[ENUM] : [];
    if (rule[ENUM].indexOf(value2) === -1) {
      errors.push(format(options.messages[ENUM], rule.fullField, rule[ENUM].join(", ")));
    }
  }
  function pattern$1(rule, value2, source, errors, options) {
    if (rule.pattern) {
      if (rule.pattern instanceof RegExp) {
        rule.pattern.lastIndex = 0;
        if (!rule.pattern.test(value2)) {
          errors.push(format(options.messages.pattern.mismatch, rule.fullField, value2, rule.pattern));
        }
      } else if (typeof rule.pattern === "string") {
        const _pattern = new RegExp(rule.pattern);
        if (!_pattern.test(value2)) {
          errors.push(format(options.messages.pattern.mismatch, rule.fullField, value2, rule.pattern));
        }
      }
    }
  }
  const rules = {
    required,
    whitespace,
    type,
    range,
    enum: enumerable,
    pattern: pattern$1
  };
  function string(rule, value2, callback, source, options) {
    const errors = [];
    const validate2 = rule.required || !rule.required && source.hasOwnProperty(rule.field);
    if (validate2) {
      if (isEmptyValue(value2, "string") && !rule.required) {
        return callback();
      }
      rules.required(rule, value2, source, errors, options, "string");
      if (!isEmptyValue(value2, "string")) {
        rules.type(rule, value2, source, errors, options);
        rules.range(rule, value2, source, errors, options);
        rules.pattern(rule, value2, source, errors, options);
        if (rule.whitespace === true) {
          rules.whitespace(rule, value2, source, errors, options);
        }
      }
    }
    callback(errors);
  }
  function method2(rule, value2, callback, source, options) {
    const errors = [];
    const validate2 = rule.required || !rule.required && source.hasOwnProperty(rule.field);
    if (validate2) {
      if (isEmptyValue(value2) && !rule.required) {
        return callback();
      }
      rules.required(rule, value2, source, errors, options);
      if (value2 !== void 0) {
        rules.type(rule, value2, source, errors, options);
      }
    }
    callback(errors);
  }
  function number2(rule, value2, callback, source, options) {
    const errors = [];
    const validate2 = rule.required || !rule.required && source.hasOwnProperty(rule.field);
    if (validate2) {
      if (value2 === "") {
        value2 = void 0;
      }
      if (isEmptyValue(value2) && !rule.required) {
        return callback();
      }
      rules.required(rule, value2, source, errors, options);
      if (value2 !== void 0) {
        rules.type(rule, value2, source, errors, options);
        rules.range(rule, value2, source, errors, options);
      }
    }
    callback(errors);
  }
  function _boolean(rule, value2, callback, source, options) {
    const errors = [];
    const validate2 = rule.required || !rule.required && source.hasOwnProperty(rule.field);
    if (validate2) {
      if (isEmptyValue(value2) && !rule.required) {
        return callback();
      }
      rules.required(rule, value2, source, errors, options);
      if (value2 !== void 0) {
        rules.type(rule, value2, source, errors, options);
      }
    }
    callback(errors);
  }
  function regexp2(rule, value2, callback, source, options) {
    const errors = [];
    const validate2 = rule.required || !rule.required && source.hasOwnProperty(rule.field);
    if (validate2) {
      if (isEmptyValue(value2) && !rule.required) {
        return callback();
      }
      rules.required(rule, value2, source, errors, options);
      if (!isEmptyValue(value2)) {
        rules.type(rule, value2, source, errors, options);
      }
    }
    callback(errors);
  }
  function integer2(rule, value2, callback, source, options) {
    const errors = [];
    const validate2 = rule.required || !rule.required && source.hasOwnProperty(rule.field);
    if (validate2) {
      if (isEmptyValue(value2) && !rule.required) {
        return callback();
      }
      rules.required(rule, value2, source, errors, options);
      if (value2 !== void 0) {
        rules.type(rule, value2, source, errors, options);
        rules.range(rule, value2, source, errors, options);
      }
    }
    callback(errors);
  }
  function floatFn(rule, value2, callback, source, options) {
    const errors = [];
    const validate2 = rule.required || !rule.required && source.hasOwnProperty(rule.field);
    if (validate2) {
      if (isEmptyValue(value2) && !rule.required) {
        return callback();
      }
      rules.required(rule, value2, source, errors, options);
      if (value2 !== void 0) {
        rules.type(rule, value2, source, errors, options);
        rules.range(rule, value2, source, errors, options);
      }
    }
    callback(errors);
  }
  function array2(rule, value2, callback, source, options) {
    const errors = [];
    const validate2 = rule.required || !rule.required && source.hasOwnProperty(rule.field);
    if (validate2) {
      if (isEmptyValue(value2, "array") && !rule.required) {
        return callback();
      }
      rules.required(rule, value2, source, errors, options, "array");
      if (!isEmptyValue(value2, "array")) {
        rules.type(rule, value2, source, errors, options);
        rules.range(rule, value2, source, errors, options);
      }
    }
    callback(errors);
  }
  function object2(rule, value2, callback, source, options) {
    const errors = [];
    const validate2 = rule.required || !rule.required && source.hasOwnProperty(rule.field);
    if (validate2) {
      if (isEmptyValue(value2) && !rule.required) {
        return callback();
      }
      rules.required(rule, value2, source, errors, options);
      if (value2 !== void 0) {
        rules.type(rule, value2, source, errors, options);
      }
    }
    callback(errors);
  }
  const ENUM$1 = "enum";
  function enumerable$1(rule, value2, callback, source, options) {
    const errors = [];
    const validate2 = rule.required || !rule.required && source.hasOwnProperty(rule.field);
    if (validate2) {
      if (isEmptyValue(value2) && !rule.required) {
        return callback();
      }
      rules.required(rule, value2, source, errors, options);
      if (value2 !== void 0) {
        rules[ENUM$1](rule, value2, source, errors, options);
      }
    }
    callback(errors);
  }
  function pattern$2(rule, value2, callback, source, options) {
    const errors = [];
    const validate2 = rule.required || !rule.required && source.hasOwnProperty(rule.field);
    if (validate2) {
      if (isEmptyValue(value2, "string") && !rule.required) {
        return callback();
      }
      rules.required(rule, value2, source, errors, options);
      if (!isEmptyValue(value2, "string")) {
        rules.pattern(rule, value2, source, errors, options);
      }
    }
    callback(errors);
  }
  function date2(rule, value2, callback, source, options) {
    const errors = [];
    const validate2 = rule.required || !rule.required && source.hasOwnProperty(rule.field);
    if (validate2) {
      if (isEmptyValue(value2) && !rule.required) {
        return callback();
      }
      rules.required(rule, value2, source, errors, options);
      if (!isEmptyValue(value2)) {
        let dateObject;
        if (typeof value2 === "number") {
          dateObject = new Date(value2);
        } else {
          dateObject = value2;
        }
        rules.type(rule, dateObject, source, errors, options);
        if (dateObject) {
          rules.range(rule, dateObject.getTime(), source, errors, options);
        }
      }
    }
    callback(errors);
  }
  function required$1(rule, value2, callback, source, options) {
    const errors = [];
    const type2 = Array.isArray(value2) ? "array" : typeof value2;
    rules.required(rule, value2, source, errors, options, type2);
    callback(errors);
  }
  function type$1(rule, value2, callback, source, options) {
    const ruleType = rule.type;
    const errors = [];
    const validate2 = rule.required || !rule.required && source.hasOwnProperty(rule.field);
    if (validate2) {
      if (isEmptyValue(value2, ruleType) && !rule.required) {
        return callback();
      }
      rules.required(rule, value2, source, errors, options, ruleType);
      if (!isEmptyValue(value2, ruleType)) {
        rules.type(rule, value2, source, errors, options);
      }
    }
    callback(errors);
  }
  function any(rule, value2, callback, source, options) {
    const errors = [];
    const validate2 = rule.required || !rule.required && source.hasOwnProperty(rule.field);
    if (validate2) {
      if (isEmptyValue(value2) && !rule.required) {
        return callback();
      }
      rules.required(rule, value2, source, errors, options);
    }
    callback(errors);
  }
  const validators = {
    string,
    method: method2,
    number: number2,
    boolean: _boolean,
    regexp: regexp2,
    integer: integer2,
    float: floatFn,
    array: array2,
    object: object2,
    enum: enumerable$1,
    pattern: pattern$2,
    date: date2,
    url: type$1,
    hex: type$1,
    email: type$1,
    required: required$1,
    any
  };
  function newMessages() {
    return {
      default: "Validation error on field %s",
      required: "%s is required",
      enum: "%s must be one of %s",
      whitespace: "%s cannot be empty",
      date: {
        format: "%s date %s is invalid for format %s",
        parse: "%s date could not be parsed, %s is invalid ",
        invalid: "%s date %s is invalid"
      },
      types: {
        string: "%s is not a %s",
        method: "%s is not a %s (function)",
        array: "%s is not an %s",
        object: "%s is not an %s",
        number: "%s is not a %s",
        date: "%s is not a %s",
        boolean: "%s is not a %s",
        integer: "%s is not an %s",
        float: "%s is not a %s",
        regexp: "%s is not a valid %s",
        email: "%s is not a valid %s",
        url: "%s is not a valid %s",
        hex: "%s is not a valid %s"
      },
      string: {
        len: "%s must be exactly %s characters",
        min: "%s must be at least %s characters",
        max: "%s cannot be longer than %s characters",
        range: "%s must be between %s and %s characters"
      },
      number: {
        len: "%s must equal %s",
        min: "%s cannot be less than %s",
        max: "%s cannot be greater than %s",
        range: "%s must be between %s and %s"
      },
      array: {
        len: "%s must be exactly %s in length",
        min: "%s cannot be less than %s in length",
        max: "%s cannot be greater than %s in length",
        range: "%s must be between %s and %s in length"
      },
      pattern: {
        mismatch: "%s value %s does not match pattern %s"
      },
      clone: function clone2() {
        const cloned = JSON.parse(JSON.stringify(this));
        cloned.clone = this.clone;
        return cloned;
      }
    };
  }
  const messages = newMessages();
  function Schema(descriptor) {
    this.rules = null;
    this._messages = messages;
    this.define(descriptor);
  }
  Schema.prototype = {
    messages: function messages2(_messages) {
      if (_messages) {
        this._messages = deepMerge$1(newMessages(), _messages);
      }
      return this._messages;
    },
    define: function define(rules2) {
      if (!rules2) {
        throw new Error("Cannot configure a schema with no rules");
      }
      if (typeof rules2 !== "object" || Array.isArray(rules2)) {
        throw new Error("Rules must be an object");
      }
      this.rules = {};
      let z;
      let item;
      for (z in rules2) {
        if (rules2.hasOwnProperty(z)) {
          item = rules2[z];
          this.rules[z] = Array.isArray(item) ? item : [item];
        }
      }
    },
    validate: function validate(source_, o, oc) {
      const _this = this;
      if (o === void 0) {
        o = {};
      }
      if (oc === void 0) {
        oc = function oc2() {
        };
      }
      let source = source_;
      let options = o;
      let callback = oc;
      if (typeof options === "function") {
        callback = options;
        options = {};
      }
      if (!this.rules || Object.keys(this.rules).length === 0) {
        if (callback) {
          callback();
        }
        return Promise.resolve();
      }
      function complete(results) {
        let i;
        let errors = [];
        let fields = {};
        function add(e) {
          if (Array.isArray(e)) {
            let _errors;
            errors = (_errors = errors).concat.apply(_errors, e);
          } else {
            errors.push(e);
          }
        }
        for (i = 0; i < results.length; i++) {
          add(results[i]);
        }
        if (!errors.length) {
          errors = null;
          fields = null;
        } else {
          fields = convertFieldsError(errors);
        }
        callback(errors, fields);
      }
      if (options.messages) {
        let messages$1 = this.messages();
        if (messages$1 === messages) {
          messages$1 = newMessages();
        }
        deepMerge$1(messages$1, options.messages);
        options.messages = messages$1;
      } else {
        options.messages = this.messages();
      }
      let arr;
      let value2;
      const series = {};
      const keys = options.keys || Object.keys(this.rules);
      keys.forEach((z) => {
        arr = _this.rules[z];
        value2 = source[z];
        arr.forEach((r) => {
          let rule = r;
          if (typeof rule.transform === "function") {
            if (source === source_) {
              source = { ...source };
            }
            value2 = source[z] = rule.transform(value2);
          }
          if (typeof rule === "function") {
            rule = {
              validator: rule
            };
          } else {
            rule = { ...rule };
          }
          rule.validator = _this.getValidationMethod(rule);
          rule.field = z;
          rule.fullField = rule.fullField || z;
          rule.type = _this.getType(rule);
          if (!rule.validator) {
            return;
          }
          series[z] = series[z] || [];
          series[z].push({
            rule,
            value: value2,
            source,
            field: z
          });
        });
      });
      const errorFields = {};
      return asyncMap(series, options, (data, doIt) => {
        const { rule } = data;
        let deep = (rule.type === "object" || rule.type === "array") && (typeof rule.fields === "object" || typeof rule.defaultField === "object");
        deep = deep && (rule.required || !rule.required && data.value);
        rule.field = data.field;
        function addFullfield(key, schema) {
          return { ...schema, fullField: `${rule.fullField}.${key}` };
        }
        function cb(e) {
          if (e === void 0) {
            e = [];
          }
          let errors = e;
          if (!Array.isArray(errors)) {
            errors = [errors];
          }
          if (!options.suppressWarning && errors.length) {
            Schema.warning("async-validator:", errors);
          }
          if (errors.length && rule.message) {
            errors = [].concat(rule.message);
          }
          errors = errors.map(complementError(rule));
          if (options.first && errors.length) {
            errorFields[rule.field] = 1;
            return doIt(errors);
          }
          if (!deep) {
            doIt(errors);
          } else {
            if (rule.required && !data.value) {
              if (rule.message) {
                errors = [].concat(rule.message).map(complementError(rule));
              } else if (options.error) {
                errors = [options.error(rule, format(options.messages.required, rule.field))];
              } else {
                errors = [];
              }
              return doIt(errors);
            }
            let fieldsSchema = {};
            if (rule.defaultField) {
              for (const k in data.value) {
                if (data.value.hasOwnProperty(k)) {
                  fieldsSchema[k] = rule.defaultField;
                }
              }
            }
            fieldsSchema = { ...fieldsSchema, ...data.rule.fields };
            for (const f in fieldsSchema) {
              if (fieldsSchema.hasOwnProperty(f)) {
                const fieldSchema = Array.isArray(fieldsSchema[f]) ? fieldsSchema[f] : [fieldsSchema[f]];
                fieldsSchema[f] = fieldSchema.map(addFullfield.bind(null, f));
              }
            }
            const schema = new Schema(fieldsSchema);
            schema.messages(options.messages);
            if (data.rule.options) {
              data.rule.options.messages = options.messages;
              data.rule.options.error = options.error;
            }
            schema.validate(data.value, data.rule.options || options, (errs) => {
              const finalErrors = [];
              if (errors && errors.length) {
                finalErrors.push.apply(finalErrors, errors);
              }
              if (errs && errs.length) {
                finalErrors.push.apply(finalErrors, errs);
              }
              doIt(finalErrors.length ? finalErrors : null);
            });
          }
        }
        let res;
        if (rule.asyncValidator) {
          res = rule.asyncValidator(rule, data.value, cb, data.source, options);
        } else if (rule.validator) {
          res = rule.validator(rule, data.value, cb, data.source, options);
          if (res === true) {
            cb();
          } else if (res === false) {
            cb(rule.message || `${rule.field} fails`);
          } else if (res instanceof Array) {
            cb(res);
          } else if (res instanceof Error) {
            cb(res.message);
          }
        }
        if (res && res.then) {
          res.then(() => cb(), (e) => cb(e));
        }
      }, (results) => {
        complete(results);
      });
    },
    getType: function getType(rule) {
      if (rule.type === void 0 && rule.pattern instanceof RegExp) {
        rule.type = "pattern";
      }
      if (typeof rule.validator !== "function" && rule.type && !validators.hasOwnProperty(rule.type)) {
        throw new Error(format("Unknown rule type %s", rule.type));
      }
      return rule.type || "string";
    },
    getValidationMethod: function getValidationMethod(rule) {
      if (typeof rule.validator === "function") {
        return rule.validator;
      }
      const keys = Object.keys(rule);
      const messageIndex = keys.indexOf("message");
      if (messageIndex !== -1) {
        keys.splice(messageIndex, 1);
      }
      if (keys.length === 1 && keys[0] === "required") {
        return validators.required;
      }
      return validators[this.getType(rule)] || false;
    }
  };
  Schema.register = function register(type2, validator) {
    if (typeof validator !== "function") {
      throw new Error("Cannot register a validator by type, validator is not a function");
    }
    validators[type2] = validator;
  };
  Schema.warning = warning;
  Schema.messages = messages;
  Schema.warning = function() {
  };
  const _sfc_main$15 = {
    name: "u-form",
    mixins: [mpMixin, mixin, props$f],
    provide() {
      return {
        uForm: this
      };
    },
    data() {
      return {
        formRules: {},
        // 规则校验器
        validator: {},
        // 原始的model快照，用于resetFields方法重置表单时使用
        originalModel: null
      };
    },
    watch: {
      // 监听规则的变化
      rules: {
        immediate: true,
        handler(n) {
          this.setRules(n);
        }
      },
      // 监听属性的变化，通知子组件u-form-item重新获取信息
      propsChange(n) {
        var _a;
        if ((_a = this.children) == null ? void 0 : _a.length) {
          this.children.map((child) => {
            typeof child.updateParentData == "function" && child.updateParentData();
          });
        }
      },
      // 监听model的初始值作为重置表单的快照
      model: {
        immediate: true,
        handler(n) {
          if (!this.originalModel) {
            this.originalModel = deepClone(n);
          }
        }
      }
    },
    computed: {
      propsChange() {
        return [
          this.errorType,
          this.borderBottom,
          this.labelPosition,
          this.labelWidth,
          this.labelAlign,
          this.labelStyle
        ];
      }
    },
    created() {
      this.children = [];
    },
    methods: {
      // 手动设置校验的规则，如果规则中有函数的话，微信小程序中会过滤掉，所以只能手动调用设置规则
      setRules(rules2) {
        if (Object.keys(rules2).length === 0)
          return;
        if (Object.keys(this.model).length === 0) {
          error("设置rules，model必须设置！如果已经设置，请刷新页面。");
          return;
        }
        this.formRules = rules2;
        this.validator = new Schema(rules2);
      },
      // 清空所有u-form-item组件的内容，本质上是调用了u-form-item组件中的resetField()方法
      resetFields() {
        this.resetModel();
      },
      // 重置model为初始值的快照
      resetModel(obj) {
        this.children.map((child) => {
          const prop = child == null ? void 0 : child.prop;
          const value2 = getProperty(this.originalModel, prop);
          setProperty(this.model, prop, value2);
        });
      },
      // 清空校验结果
      clearValidate(props2) {
        props2 = [].concat(props2);
        this.children.map((child) => {
          if (props2[0] === void 0 || props2.includes(child.prop)) {
            child.message = null;
          }
        });
      },
      // 对部分表单字段进行校验
      async validateField(value2, callback, event = null) {
        this.$nextTick(() => {
          const errorsRes = [];
          value2 = [].concat(value2);
          let promises = this.children.map((child) => {
            return new Promise((resolve, reject) => {
              const childErrors = [];
              if (value2.includes(child.prop)) {
                const propertyVal = getProperty(
                  this.model,
                  child.prop
                );
                const propertyChain = child.prop.split(".");
                const propertyName = propertyChain[propertyChain.length - 1];
                let rule = [];
                if (child.itemRules && child.itemRules.length > 0) {
                  rule = child.itemRules;
                } else {
                  rule = this.formRules[child.prop];
                }
                if (!rule) {
                  resolve();
                  return;
                }
                const rules2 = [].concat(rule);
                if (!rules2.length) {
                  resolve();
                }
                for (let i = 0; i < rules2.length; i++) {
                  const ruleItem = rules2[i];
                  const trigger = [].concat(ruleItem == null ? void 0 : ruleItem.trigger);
                  if (event && !trigger.includes(event)) {
                    resolve();
                    continue;
                  }
                  const validator = new Schema({
                    [propertyName]: ruleItem
                  });
                  validator.validate(
                    {
                      [propertyName]: propertyVal
                    },
                    (errors, fields) => {
                      var _a;
                      if (test.array(errors)) {
                        errors.forEach((element) => {
                          element.prop = child.prop;
                        });
                        errorsRes.push(...errors);
                        childErrors.push(...errors);
                      }
                      child.message = ((_a = childErrors[0]) == null ? void 0 : _a.message) ? childErrors[0].message : null;
                      if (i == rules2.length - 1) {
                        resolve(errorsRes);
                      }
                    }
                  );
                }
              } else {
                resolve({});
              }
            });
          });
          Promise.all(promises).then((results) => {
            typeof callback === "function" && callback(errorsRes);
          }).catch((error2) => {
            formatAppLog("error", "at uni_modules/uview-plus/components/u-form/u-form.vue:216", "An error occurred:", error2);
          });
        });
      },
      // 校验全部数据
      validate(callback) {
        if (Object.keys(this.formRules).length === 0) {
          error("未设置rules，请看文档说明！如果已经设置，请刷新页面。");
          return;
        }
        return new Promise((resolve, reject) => {
          this.$nextTick(() => {
            const formItemProps = this.children.map(
              (item) => item.prop
            );
            this.validateField(formItemProps, (errors) => {
              if (errors.length) {
                this.errorType === "toast" && toast(errors[0].message);
                reject(errors);
              } else {
                resolve(true);
              }
            });
          });
        });
      }
    }
  };
  function _sfc_render$14(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock("view", { class: "u-form" }, [
      vue.renderSlot(_ctx.$slots, "default")
    ]);
  }
  const __easycom_4$2 = /* @__PURE__ */ _export_sfc(_sfc_main$15, [["render", _sfc_render$14], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-form/u-form.vue"]]);
  const matchMobile = /^1[3456789]\d{9}$/;
  const matchPassword = /^(?=.*[a-zA-Z])(?=.*\d)(?=.*[\W_]).{8}$/;
  const matchIdNumber = /^[1-9]\d{5}[1-9]\d{3}((0\d)|(1[0-2]))(([0|1|2]\d)|3[0-1])\d{3}([0-9]|X)$/;
  const _imports_0$1 = "/static/logo.png";
  const _sfc_main$14 = {
    __name: "index",
    setup(__props, { expose: __expose }) {
      __expose();
      const userStore = useUserStore();
      const loginForm = vue.ref(null);
      const form = vue.reactive({
        userPhone: "",
        smsVerifyCode: "",
        userPassword: ""
      });
      const state = vue.reactive({
        password: true,
        message: false
      });
      const rules2 = vue.computed(() => {
        return {
          userPhone: [
            {
              type: "string",
              required: true,
              message: "请输入手机号",
              trigger: ["blur", "change"]
            },
            {
              message: "手机号码不正确",
              pattern: matchMobile
            }
          ],
          userPassword: [{
            type: "string",
            required: true,
            message: "请输入密码",
            trigger: ["blur", "change"]
          }],
          smsVerifyCode: [{
            type: "string",
            required: true,
            min: 6,
            message: "请输入六位验证码",
            trigger: ["blur", "change"]
          }]
        };
      });
      const toRole = () => {
        uni.reLaunch({
          url: "/pages/login/role"
        });
      };
      const toRegister = () => {
        uni.navigateTo({
          url: "/pages/login/register"
        });
      };
      const toForget = () => {
        uni.navigateTo({
          url: "/pages/login/forget"
        });
      };
      const onSubmit = async () => {
        const valid = await loginForm.value.validate();
        if (valid) {
          const {
            retCode,
            result
          } = await uni.Request.login({
            ...form,
            userType: userStore.userInfo.type
          });
          if (retCode == "000") {
            userStore.setToken(result);
            uni.reLaunch({
              url: "/pages/home/index"
            });
          }
        }
      };
      const tips = vue.ref("");
      const value2 = vue.ref("");
      const uCodeRef = vue.ref(null);
      const codeChange = (text) => {
        tips.value = text;
      };
      const getCode = async () => {
        await loginForm.value.validateField("userPhone", async (res) => {
          if (!res.length)
            if (uCodeRef.value.canGetCode) {
              const res2 = await uni.Request.sendSmsCheck({
                userPhone: form.userPhone,
                userType: userStore.userInfo.type,
                smsCheckType: "0"
              });
              if (res2.retCode == "000") {
                const res3 = await uni.Request.getSmsVerifyCode({
                  userPhone: form.userPhone
                });
                if (res3.retCode == "000") {
                  uni.$u.toast("验证码已发送");
                  uCodeRef.value.start();
                }
              }
            } else {
              uni.$u.toast("倒计时结束后再发送");
            }
        });
      };
      const __returned__ = { userStore, loginForm, form, state, rules: rules2, toRole, toRegister, toForget, onSubmit, tips, value: value2, uCodeRef, codeChange, getCode, get matchMobile() {
        return matchMobile;
      }, get matchPassword() {
        return matchPassword;
      }, reactive: vue.reactive, ref: vue.ref, computed: vue.computed, get useUserStore() {
        return useUserStore;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$13(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_input = resolveEasycom(vue.resolveDynamicComponent("up-input"), __easycom_0$4);
    const _component_up_form_item = resolveEasycom(vue.resolveDynamicComponent("up-form-item"), __easycom_1$5);
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    const _component_up_code = resolveEasycom(vue.resolveDynamicComponent("up-code"), __easycom_2$1);
    const _component_up_button = resolveEasycom(vue.resolveDynamicComponent("up-button"), __easycom_5$1);
    const _component_up_form = resolveEasycom(vue.resolveDynamicComponent("up-form"), __easycom_4$2);
    return vue.openBlock(), vue.createElementBlock("view", { class: "text-center p-[40px]" }, [
      vue.createElementVNode("view", { class: "" }, [
        vue.createElementVNode("image", {
          src: _imports_0$1,
          mode: "",
          class: "w-[100px] h-[100px] my-[20px]"
        }),
        vue.createElementVNode("view", { class: "text-[20px]" }, " 非羁押监管平台 "),
        vue.createElementVNode(
          "view",
          { class: "" },
          vue.toDisplayString(`非羁押${$setup.userStore.userInfo.type == "5" ? "" : "管理"}人员`),
          1
          /* TEXT */
        ),
        vue.createVNode(_component_up_form, {
          labelPosition: "left",
          model: $setup.form,
          rules: $setup.rules,
          ref: "loginForm"
        }, {
          default: vue.withCtx(() => [
            vue.createVNode(_component_up_form_item, {
              label: "",
              prop: "userPhone",
              borderBottom: ""
            }, {
              default: vue.withCtx(() => [
                vue.createVNode(_component_up_input, {
                  modelValue: $setup.form.userPhone,
                  "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.form.userPhone = $event),
                  border: "bottom",
                  type: "number",
                  prefixIcon: "account",
                  maxlength: "11",
                  placeholder: "手机号"
                }, null, 8, ["modelValue"])
              ]),
              _: 1
              /* STABLE */
            }),
            !$setup.state.message ? (vue.openBlock(), vue.createBlock(_component_up_form_item, {
              key: 0,
              label: "",
              prop: "userPassword",
              borderBottom: ""
            }, {
              default: vue.withCtx(() => [
                vue.createVNode(_component_up_input, {
                  modelValue: $setup.form.userPassword,
                  "onUpdate:modelValue": _cache[3] || (_cache[3] = ($event) => $setup.form.userPassword = $event),
                  border: "bottom",
                  prefixIcon: "lock",
                  password: $setup.state.password,
                  placeholder: "密码",
                  maxlength: "8"
                }, vue.createSlots({
                  _: 2
                  /* DYNAMIC */
                }, [
                  $setup.form.userPassword ? {
                    name: "suffix",
                    fn: vue.withCtx(() => [
                      !$setup.state.password ? (vue.openBlock(), vue.createBlock(_component_u_icon, {
                        key: 0,
                        name: "eye",
                        size: "20",
                        onClick: _cache[1] || (_cache[1] = ($event) => $setup.state.password = !$setup.state.password)
                      })) : vue.createCommentVNode("v-if", true),
                      $setup.state.password ? (vue.openBlock(), vue.createBlock(_component_u_icon, {
                        key: 1,
                        name: "eye-off",
                        size: "20",
                        onClick: _cache[2] || (_cache[2] = ($event) => $setup.state.password = !$setup.state.password)
                      })) : vue.createCommentVNode("v-if", true)
                    ]),
                    key: "0"
                  } : void 0
                ]), 1032, ["modelValue", "password"])
              ]),
              _: 1
              /* STABLE */
            })) : vue.createCommentVNode("v-if", true),
            $setup.state.message ? (vue.openBlock(), vue.createBlock(_component_up_form_item, {
              key: 1,
              label: "",
              prop: "smsVerifyCode",
              borderBottom: ""
            }, {
              default: vue.withCtx(() => [
                vue.createVNode(_component_up_input, {
                  modelValue: $setup.form.smsVerifyCode,
                  "onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => $setup.form.smsVerifyCode = $event),
                  border: "bottom",
                  type: "number",
                  prefixIcon: "email",
                  placeholder: "短信验证码",
                  maxlength: "6"
                }, {
                  suffix: vue.withCtx(() => [
                    vue.createVNode(
                      _component_up_code,
                      {
                        seconds: 60,
                        ref: "uCodeRef",
                        onChange: $setup.codeChange
                      },
                      null,
                      512
                      /* NEED_PATCH */
                    ),
                    vue.createVNode(_component_up_button, {
                      plain: "",
                      onClick: $setup.getCode,
                      text: $setup.tips,
                      type: "primary",
                      size: "mini"
                    }, null, 8, ["text"])
                  ]),
                  _: 1
                  /* STABLE */
                }, 8, ["modelValue"])
              ]),
              _: 1
              /* STABLE */
            })) : vue.createCommentVNode("v-if", true),
            vue.createElementVNode("view", { class: "flex justify-between my-[10px]" }, [
              vue.createElementVNode(
                "view",
                {
                  class: "text-[#00aaff]",
                  onClick: _cache[5] || (_cache[5] = ($event) => $setup.state.message = !$setup.state.message)
                },
                vue.toDisplayString(`用${$setup.state.message ? "密码" : "短信验证码"}登录`),
                1
                /* TEXT */
              ),
              !$setup.state.message ? (vue.openBlock(), vue.createElementBlock("view", {
                key: 0,
                class: "text-[#999]",
                onClick: $setup.toForget
              }, " 忘记密码 ")) : vue.createCommentVNode("v-if", true)
            ])
          ]),
          _: 1
          /* STABLE */
        }, 8, ["model", "rules"]),
        vue.createElementVNode("view", { class: "my-[20px] flex justify-center" }, [
          vue.createElementVNode("view", { class: "w-[250px] mt-[40px]" }, [
            vue.createVNode(_component_up_button, {
              type: "primary",
              onClick: $setup.onSubmit,
              shape: "circle"
            }, {
              default: vue.withCtx(() => [
                vue.createTextVNode(" 登录 ")
              ]),
              _: 1
              /* STABLE */
            })
          ])
        ]),
        $setup.userStore.userInfo.type == "5" ? (vue.openBlock(), vue.createElementBlock("view", {
          key: 0,
          class: "text-[#00aaff] my-[20px] inline-block",
          onClick: $setup.toRegister
        }, " 注册 ")) : vue.createCommentVNode("v-if", true),
        vue.createElementVNode("view", {
          class: "text-[#00aaff]",
          onClick: $setup.toRole
        }, " 切换登录方式 "),
        vue.createCommentVNode(" </van-form> ")
      ])
    ]);
  }
  const PagesLoginIndex = /* @__PURE__ */ _export_sfc(_sfc_main$14, [["render", _sfc_render$13], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/login/index.vue"]]);
  const props$e = defineMixin({
    props: {
      // 标题
      title: {
        type: [String, Number],
        default: () => props$C.stepsItem.title
      },
      // 描述文本
      desc: {
        type: [String, Number],
        default: () => props$C.stepsItem.desc
      },
      // 图标大小
      iconSize: {
        type: [String, Number],
        default: () => props$C.stepsItem.iconSize
      },
      // 当前步骤是否处于失败状态
      error: {
        type: Boolean,
        default: () => props$C.stepsItem.error
      },
      // 自定义样式
      itemStyle: {
        type: [Object],
        default: {}
      }
    }
  });
  const _sfc_main$13 = {
    name: "u-steps-item",
    mixins: [mpMixin, mixin, props$e],
    data() {
      return {
        index: 0,
        childLength: 0,
        showLine: false,
        size: {
          height: 0,
          width: 0
        },
        parentData: {
          direction: "row",
          current: 0,
          activeColor: "",
          inactiveColor: "",
          activeIcon: "",
          inactiveIcon: "",
          dot: false
        }
      };
    },
    watch: {
      "parentData"(newValue, oldValue) {
      }
    },
    created() {
      this.init();
    },
    computed: {
      lineStyle() {
        var _a, _b;
        const style = {};
        if (this.parentData.direction === "row") {
          style.width = this.size.width + "px";
          style.left = this.size.width / 2 + "px";
        } else {
          style.height = this.size.height + "px";
        }
        style.backgroundColor = ((_b = (_a = this.parent.children) == null ? void 0 : _a[this.index + 1]) == null ? void 0 : _b.error) ? color.error : this.index < this.parentData.current ? this.parentData.activeColor : this.parentData.inactiveColor;
        return style;
      },
      itemStyleInner() {
        return {
          ...this.itemStyle
        };
      },
      statusClass() {
        const {
          index: index2,
          error: error2
        } = this;
        const {
          current
        } = this.parentData;
        if (current == index2) {
          return error2 === true ? "error" : "process";
        } else if (error2) {
          return "error";
        } else if (current > index2) {
          return "finish";
        } else {
          return "wait";
        }
      },
      statusColor() {
        let colorTmp = "";
        switch (this.statusClass) {
          case "finish":
            colorTmp = this.parentData.activeColor;
            break;
          case "error":
            colorTmp = color.error;
            break;
          case "process":
            colorTmp = this.parentData.dot ? this.parentData.activeColor : "transparent";
            break;
          default:
            colorTmp = this.parentData.inactiveColor;
            break;
        }
        return colorTmp;
      },
      contentStyle() {
        const style = {};
        if (this.parentData.direction === "column") {
          style.marginLeft = this.parentData.dot ? "2px" : "6px";
          style.marginTop = this.parentData.dot ? "0px" : "6px";
        } else {
          style.marginTop = this.parentData.dot ? "2px" : "6px";
          style.marginLeft = this.parentData.dot ? "2px" : "6px";
        }
        return style;
      }
    },
    mounted() {
      this.parent && this.parent.updateFromChild();
      sleep().then(() => {
        this.getStepsItemRect();
      });
    },
    methods: {
      init() {
        this.updateParentData();
        if (!this.parent) {
          return error("u-steps-item必须要搭配u-steps组件使用");
        }
        this.index = this.parent.children.indexOf(this);
        this.childLength = this.parent.children.length;
      },
      updateParentData() {
        this.getParentData("u-steps");
      },
      // 父组件数据发生变化
      updateFromParent() {
        this.init();
      },
      // 获取组件的尺寸，用于设置横线的位置
      getStepsItemRect() {
        this.$uGetRect(".u-steps-item").then((size) => {
          this.size = size;
        });
      }
    }
  };
  function _sfc_render$12(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    const _component_up_text = resolveEasycom(vue.resolveDynamicComponent("up-text"), __easycom_1$9);
    return vue.openBlock(), vue.createElementBlock(
      "view",
      {
        class: vue.normalizeClass(["u-steps-item", [`u-steps-item--${$data.parentData.direction}`]]),
        ref: "u-steps-item"
      },
      [
        $data.index + 1 < $data.childLength ? (vue.openBlock(), vue.createElementBlock(
          "view",
          {
            key: 0,
            class: vue.normalizeClass(["u-steps-item__line", [`u-steps-item__line--${$data.parentData.direction}`]]),
            style: vue.normalizeStyle([$options.lineStyle])
          },
          null,
          6
          /* CLASS, STYLE */
        )) : vue.createCommentVNode("v-if", true),
        vue.createElementVNode(
          "view",
          {
            class: vue.normalizeClass(["u-steps-item__wrapper", [`u-steps-item__wrapper--${$data.parentData.direction}`, $data.parentData.dot && `u-steps-item__wrapper--${$data.parentData.direction}--dot`]]),
            style: vue.normalizeStyle([$options.itemStyleInner])
          },
          [
            vue.renderSlot(_ctx.$slots, "icon", {}, () => [
              $data.parentData.dot ? (vue.openBlock(), vue.createElementBlock(
                "view",
                {
                  key: 0,
                  class: "u-steps-item__wrapper__dot",
                  style: vue.normalizeStyle({
                    backgroundColor: $options.statusColor
                  })
                },
                null,
                4
                /* STYLE */
              )) : $data.parentData.activeIcon || $data.parentData.inactiveIcon ? (vue.openBlock(), vue.createElementBlock("view", {
                key: 1,
                class: "u-steps-item__wrapper__icon"
              }, [
                vue.createVNode(_component_u_icon, {
                  name: $data.index <= $data.parentData.current ? $data.parentData.activeIcon : $data.parentData.inactiveIcon,
                  size: _ctx.iconSize,
                  color: $data.index <= $data.parentData.current ? $data.parentData.activeColor : $data.parentData.inactiveColor
                }, null, 8, ["name", "size", "color"])
              ])) : (vue.openBlock(), vue.createElementBlock(
                "view",
                {
                  key: 2,
                  style: vue.normalizeStyle({
                    backgroundColor: $options.statusClass === "process" ? $data.parentData.activeColor : "transparent",
                    borderColor: $options.statusColor
                  }),
                  class: "u-steps-item__wrapper__circle"
                },
                [
                  $options.statusClass === "process" || $options.statusClass === "wait" ? (vue.openBlock(), vue.createElementBlock(
                    "text",
                    {
                      key: 0,
                      class: "u-steps-item__wrapper__circle__text",
                      style: vue.normalizeStyle({
                        color: $data.index == $data.parentData.current ? "#ffffff" : $data.parentData.inactiveColor
                      })
                    },
                    vue.toDisplayString($data.index + 1),
                    5
                    /* TEXT, STYLE */
                  )) : (vue.openBlock(), vue.createBlock(_component_u_icon, {
                    key: 1,
                    color: $options.statusClass === "error" ? "error" : $data.parentData.activeColor,
                    size: "12",
                    name: $options.statusClass === "error" ? "close" : "checkmark"
                  }, null, 8, ["color", "name"]))
                ],
                4
                /* STYLE */
              ))
            ], true)
          ],
          6
          /* CLASS, STYLE */
        ),
        vue.createElementVNode(
          "view",
          {
            class: vue.normalizeClass(["u-steps-item__content", [`u-steps-item__content--${$data.parentData.direction}`]]),
            style: vue.normalizeStyle([$options.contentStyle])
          },
          [
            vue.createVNode(_component_up_text, {
              text: _ctx.title,
              type: $data.parentData.current == $data.index ? "main" : "content",
              lineHeight: "20px",
              size: $data.parentData.current == $data.index ? 14 : 13
            }, null, 8, ["text", "type", "size"]),
            vue.renderSlot(_ctx.$slots, "desc", {}, () => [
              vue.createVNode(_component_up_text, {
                text: _ctx.desc,
                type: "tips",
                size: "12"
              }, null, 8, ["text"])
            ], true)
          ],
          6
          /* CLASS, STYLE */
        ),
        vue.createCommentVNode(' <view\r\n		    class="u-steps-item__line"\r\n		    v-if="showLine && parentData.direction === \'column\'"\r\n			:class="[`u-steps-item__line--${parentData.direction}`]"\r\n		    :style="[lineStyle]"\r\n		></view> ')
      ],
      2
      /* CLASS */
    );
  }
  const __easycom_3$2 = /* @__PURE__ */ _export_sfc(_sfc_main$13, [["render", _sfc_render$12], ["__scopeId", "data-v-3c8d19a1"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-steps-item/u-steps-item.vue"]]);
  const props$d = defineMixin({
    props: {
      // 排列方向
      direction: {
        type: String,
        default: () => props$C.steps.direction
      },
      // 设置第几个步骤
      current: {
        type: [String, Number],
        default: () => props$C.steps.current
      },
      // 激活状态颜色
      activeColor: {
        type: String,
        default: () => props$C.steps.activeColor
      },
      // 未激活状态颜色
      inactiveColor: {
        type: String,
        default: () => props$C.steps.inactiveColor
      },
      // 激活状态的图标
      activeIcon: {
        type: String,
        default: () => props$C.steps.activeIcon
      },
      // 未激活状态图标
      inactiveIcon: {
        type: String,
        default: () => props$C.steps.inactiveIcon
      },
      // 是否显示点类型
      dot: {
        type: Boolean,
        default: () => props$C.steps.dot
      }
    }
  });
  const _sfc_main$12 = {
    name: "u-steps",
    mixins: [mpMixin, mixin, props$d],
    data() {
      return {};
    },
    watch: {
      children() {
        this.updateChildData();
      },
      parentData() {
        this.updateChildData();
      }
    },
    computed: {
      // 监听参数的变化，通过watch中，手动去更新子组件的数据，否则子组件不会自动变化
      parentData() {
        return [this.current, this.direction, this.activeColor, this.inactiveColor, this.activeIcon, this.inactiveIcon, this.dot];
      }
    },
    methods: {
      // 更新子组件的数据
      updateChildData() {
        this.children.map((child) => {
          test.func((child || {}).updateFromParent()) && child.updateFromParent();
        });
      },
      // 接受子组件的通知，去修改其他子组件的数据
      updateFromChild() {
        this.updateChildData();
      }
    },
    created() {
      this.children = [];
    },
    options: {
      virtualHost: false
    }
  };
  function _sfc_render$11(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock(
      "view",
      {
        class: vue.normalizeClass(["u-steps", [`u-steps--${_ctx.direction}`]])
      },
      [
        vue.renderSlot(_ctx.$slots, "default", {}, void 0, true)
      ],
      2
      /* CLASS */
    );
  }
  const __easycom_4$1 = /* @__PURE__ */ _export_sfc(_sfc_main$12, [["render", _sfc_render$11], ["__scopeId", "data-v-504c0814"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-steps/u-steps.vue"]]);
  const props$c = defineMixin({
    props: {
      // 是否展示工具条
      show: {
        type: Boolean,
        default: () => props$C.toolbar.show
      },
      // 取消按钮的文字
      cancelText: {
        type: String,
        default: () => props$C.toolbar.cancelText
      },
      // 确认按钮的文字
      confirmText: {
        type: String,
        default: () => props$C.toolbar.confirmText
      },
      // 取消按钮的颜色
      cancelColor: {
        type: String,
        default: () => props$C.toolbar.cancelColor
      },
      // 确认按钮的颜色
      confirmColor: {
        type: String,
        default: () => props$C.toolbar.confirmColor
      },
      // 标题文字
      title: {
        type: String,
        default: () => props$C.toolbar.title
      },
      // 开启右侧插槽
      rightSlot: {
        type: Boolean,
        default: false
      }
    }
  });
  const _sfc_main$11 = {
    name: "u-toolbar",
    mixins: [mpMixin, mixin, props$c],
    emits: ["confirm", "cancel"],
    created() {
    },
    methods: {
      // 点击取消按钮
      cancel() {
        this.$emit("cancel");
      },
      // 点击确定按钮
      confirm() {
        this.$emit("confirm");
      }
    }
  };
  function _sfc_render$10(_ctx, _cache, $props, $setup, $data, $options) {
    return _ctx.show ? (vue.openBlock(), vue.createElementBlock(
      "view",
      {
        key: 0,
        class: "u-toolbar",
        onTouchmove: _cache[2] || (_cache[2] = vue.withModifiers((...args) => _ctx.noop && _ctx.noop(...args), ["stop", "prevent"]))
      },
      [
        vue.createElementVNode("view", { class: "u-toolbar__left" }, [
          vue.createElementVNode("view", {
            class: "u-toolbar__cancel__wrapper",
            "hover-class": "u-hover-class"
          }, [
            vue.createElementVNode(
              "text",
              {
                class: "u-toolbar__wrapper__cancel",
                onClick: _cache[0] || (_cache[0] = (...args) => $options.cancel && $options.cancel(...args)),
                style: vue.normalizeStyle({
                  color: _ctx.cancelColor
                })
              },
              vue.toDisplayString(_ctx.cancelText),
              5
              /* TEXT, STYLE */
            )
          ])
        ]),
        _ctx.title ? (vue.openBlock(), vue.createElementBlock(
          "text",
          {
            key: 0,
            class: "u-toolbar__title u-line-1"
          },
          vue.toDisplayString(_ctx.title),
          1
          /* TEXT */
        )) : vue.createCommentVNode("v-if", true),
        vue.createElementVNode("view", { class: "u-toolbar__right" }, [
          !_ctx.rightSlot ? (vue.openBlock(), vue.createElementBlock("view", {
            key: 0,
            class: "u-toolbar__confirm__wrapper",
            "hover-class": "u-hover-class"
          }, [
            vue.createElementVNode(
              "text",
              {
                class: "u-toolbar__wrapper__confirm",
                onClick: _cache[1] || (_cache[1] = (...args) => $options.confirm && $options.confirm(...args)),
                style: vue.normalizeStyle({
                  color: _ctx.confirmColor
                })
              },
              vue.toDisplayString(_ctx.confirmText),
              5
              /* TEXT, STYLE */
            )
          ])) : vue.renderSlot(_ctx.$slots, "right", { key: 1 }, void 0, true)
        ])
      ],
      32
      /* NEED_HYDRATION */
    )) : vue.createCommentVNode("v-if", true);
  }
  const __easycom_0$3 = /* @__PURE__ */ _export_sfc(_sfc_main$11, [["render", _sfc_render$10], ["__scopeId", "data-v-eadae74e"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-toolbar/u-toolbar.vue"]]);
  const props$b = defineMixin({
    props: {
      modelValue: {
        type: Array,
        default: () => []
      },
      hasInput: {
        type: Boolean,
        default: false
      },
      placeholder: {
        type: String,
        default: () => "请选择"
      },
      // 是否展示picker弹窗
      show: {
        type: Boolean,
        default: () => props$C.picker.show
      },
      // 弹出的方向，可选值为 top bottom right left center
      popupMode: {
        type: String,
        default: () => props$C.picker.popupMode
      },
      // 是否展示顶部的操作栏
      showToolbar: {
        type: Boolean,
        default: () => props$C.picker.showToolbar
      },
      // 顶部标题
      title: {
        type: String,
        default: () => props$C.picker.title
      },
      // 对象数组，设置每一列的数据
      columns: {
        type: Array,
        default: () => props$C.picker.columns
      },
      // 是否显示加载中状态
      loading: {
        type: Boolean,
        default: () => props$C.picker.loading
      },
      // 各列中，单个选项的高度
      itemHeight: {
        type: [String, Number],
        default: () => props$C.picker.itemHeight
      },
      // 取消按钮的文字
      cancelText: {
        type: String,
        default: () => props$C.picker.cancelText
      },
      // 确认按钮的文字
      confirmText: {
        type: String,
        default: () => props$C.picker.confirmText
      },
      // 取消按钮的颜色
      cancelColor: {
        type: String,
        default: () => props$C.picker.cancelColor
      },
      // 确认按钮的颜色
      confirmColor: {
        type: String,
        default: () => props$C.picker.confirmColor
      },
      // 每列中可见选项的数量
      visibleItemCount: {
        type: [String, Number],
        default: () => props$C.picker.visibleItemCount
      },
      // 选项对象中，需要展示的属性键名
      keyName: {
        type: String,
        default: () => props$C.picker.keyName
      },
      // 是否允许点击遮罩关闭选择器
      closeOnClickOverlay: {
        type: Boolean,
        default: () => props$C.picker.closeOnClickOverlay
      },
      // 各列的默认索引
      defaultIndex: {
        type: Array,
        default: () => props$C.picker.defaultIndex
      },
      // 是否在手指松开时立即触发 change 事件。若不开启则会在滚动动画结束后触发 change 事件，只在微信2.21.1及以上有效
      immediateChange: {
        type: Boolean,
        default: () => props$C.picker.immediateChange
      },
      // 工具栏右侧插槽是否开启
      toolbarRightSlot: {
        type: Boolean,
        default: false
      }
    }
  });
  const _sfc_main$10 = {
    name: "u-picker",
    mixins: [mpMixin, mixin, props$b],
    data() {
      return {
        // 上一次选择的列索引
        lastIndex: [],
        // 索引值 ，对应picker-view的value
        innerIndex: [],
        // 各列的值
        innerColumns: [],
        // 上一次的变化列索引
        columnIndex: 0,
        showByClickInput: false
      };
    },
    watch: {
      // 监听默认索引的变化，重新设置对应的值
      defaultIndex: {
        immediate: true,
        deep: true,
        handler(n) {
          this.setIndexs(n, true);
        }
      },
      // 监听columns参数的变化
      columns: {
        immediate: true,
        deep: true,
        handler(n) {
          this.setColumns(n);
        }
      }
    },
    emits: ["close", "cancel", "confirm", "change", "update:modelValue", "update:show"],
    computed: {
      inputLabel() {
        let items = this.innerColumns.map((item, index2) => item[this.innerIndex[index2]]);
        let res = [];
        items.forEach((element) => {
          res.push(element[this.keyName]);
        });
        return res;
      },
      inputValue() {
        let items = this.innerColumns.map((item, index2) => item[this.innerIndex[index2]]);
        let res = [];
        items.forEach((element) => {
          res.push(element["id"]);
        });
        return res;
      }
    },
    methods: {
      addUnit,
      testArray: test.array,
      // 获取item需要显示的文字，判别为对象还是文本
      getItemText(item) {
        if (test.object(item)) {
          return item[this.keyName];
        } else {
          return item;
        }
      },
      // 关闭选择器
      closeHandler() {
        if (this.closeOnClickOverlay) {
          if (this.hasInput) {
            this.showByClickInput = false;
          }
          this.$emit("update:show", false);
          this.$emit("close");
        }
      },
      // 点击工具栏的取消按钮
      cancel() {
        if (this.hasInput) {
          this.showByClickInput = false;
        }
        this.$emit("update:show", false);
        this.$emit("cancel");
      },
      // 点击工具栏的确定按钮
      confirm() {
        this.$emit("update:modelValue", this.inputValue);
        if (this.hasInput) {
          this.showByClickInput = false;
        }
        this.$emit("update:show", false);
        this.$emit("confirm", {
          indexs: this.innerIndex,
          value: this.innerColumns.map((item, index2) => item[this.innerIndex[index2]]),
          values: this.innerColumns
        });
      },
      // 选择器某一列的数据发生变化时触发
      changeHandler(e) {
        const {
          value: value2
        } = e.detail;
        let index2 = 0, columnIndex = 0;
        for (let i = 0; i < value2.length; i++) {
          let item = value2[i];
          if (item !== (this.lastIndex[i] || 0)) {
            columnIndex = i;
            index2 = item;
            break;
          }
        }
        this.columnIndex = columnIndex;
        const values = this.innerColumns;
        this.setLastIndex(value2);
        this.setIndexs(value2);
        this.$emit("update:modelValue", this.inputValue);
        this.$emit("change", {
          // 微信小程序不能传递this，会因为循环引用而报错
          // picker: this,
          value: this.innerColumns.map((item, index3) => item[value2[index3]]),
          index: index2,
          indexs: value2,
          // values为当前变化列的数组内容
          values,
          columnIndex
        });
      },
      // 设置index索引，此方法可被外部调用设置
      setIndexs(index2, setLastIndex) {
        this.innerIndex = deepClone(index2);
        if (setLastIndex) {
          this.setLastIndex(index2);
        }
      },
      // 记录上一次的各列索引位置
      setLastIndex(index2) {
        this.lastIndex = deepClone(index2);
      },
      // 设置对应列选项的所有值
      setColumnValues(columnIndex, values) {
        this.innerColumns.splice(columnIndex, 1, values);
        this.setLastIndex(this.innerIndex.slice(0, columnIndex));
        let tmpIndex = deepClone(this.innerIndex);
        for (let i = 0; i < this.innerColumns.length; i++) {
          if (i > this.columnIndex) {
            tmpIndex[i] = 0;
          }
        }
        this.setIndexs(tmpIndex);
      },
      // 获取对应列的所有选项
      getColumnValues(columnIndex) {
        (async () => {
          await sleep();
        })();
        return this.innerColumns[columnIndex];
      },
      // 设置整体各列的columns的值
      setColumns(columns) {
        this.innerColumns = deepClone(columns);
        if (this.innerIndex.length === 0) {
          this.innerIndex = new Array(columns.length).fill(0);
        }
      },
      // 获取各列选中值对应的索引
      getIndexs() {
        return this.innerIndex;
      },
      // 获取各列选中的值
      getValues() {
        (async () => {
          await sleep();
        })();
        return this.innerColumns.map((item, index2) => item[this.innerIndex[index2]]);
      }
    }
  };
  function _sfc_render$$(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_toolbar = resolveEasycom(vue.resolveDynamicComponent("u-toolbar"), __easycom_0$3);
    const _component_u_loading_icon = resolveEasycom(vue.resolveDynamicComponent("u-loading-icon"), __easycom_1$6);
    const _component_u_popup = resolveEasycom(vue.resolveDynamicComponent("u-popup"), __easycom_2$2);
    return vue.openBlock(), vue.createElementBlock("view", { class: "u-picker-warrper" }, [
      _ctx.hasInput ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 0,
        class: "u-picker-input cursor-pointer",
        onClick: _cache[0] || (_cache[0] = ($event) => $data.showByClickInput = !$data.showByClickInput)
      }, [
        vue.renderSlot(_ctx.$slots, "default", {}, () => [
          vue.createElementVNode(
            "view",
            null,
            vue.toDisplayString($options.inputLabel && $options.inputLabel.length ? $options.inputLabel.join("/") : _ctx.placeholder),
            1
            /* TEXT */
          )
        ], true)
      ])) : vue.createCommentVNode("v-if", true),
      vue.createVNode(_component_u_popup, {
        show: _ctx.show || _ctx.hasInput && $data.showByClickInput,
        mode: _ctx.popupMode,
        onClose: $options.closeHandler
      }, {
        default: vue.withCtx(() => [
          vue.createElementVNode("view", { class: "u-picker" }, [
            _ctx.showToolbar ? (vue.openBlock(), vue.createBlock(_component_u_toolbar, {
              key: 0,
              cancelColor: _ctx.cancelColor,
              confirmColor: _ctx.confirmColor,
              cancelText: _ctx.cancelText,
              confirmText: _ctx.confirmText,
              title: _ctx.title,
              rightSlot: _ctx.toolbarRightSlot ? true : false,
              onCancel: $options.cancel,
              onConfirm: $options.confirm
            }, {
              right: vue.withCtx(() => [
                vue.renderSlot(_ctx.$slots, "toolbar-right", {}, void 0, true)
              ]),
              _: 3
              /* FORWARDED */
            }, 8, ["cancelColor", "confirmColor", "cancelText", "confirmText", "title", "rightSlot", "onCancel", "onConfirm"])) : vue.createCommentVNode("v-if", true),
            vue.renderSlot(_ctx.$slots, "toolbar-bottom", {}, void 0, true),
            vue.createElementVNode("picker-view", {
              class: "u-picker__view",
              indicatorStyle: `height: ${$options.addUnit(_ctx.itemHeight)}`,
              value: $data.innerIndex,
              immediateChange: _ctx.immediateChange,
              style: vue.normalizeStyle({
                height: `${$options.addUnit(_ctx.visibleItemCount * _ctx.itemHeight)}`
              }),
              onChange: _cache[1] || (_cache[1] = (...args) => $options.changeHandler && $options.changeHandler(...args))
            }, [
              (vue.openBlock(true), vue.createElementBlock(
                vue.Fragment,
                null,
                vue.renderList($data.innerColumns, (item, index2) => {
                  return vue.openBlock(), vue.createElementBlock("picker-view-column", {
                    key: index2,
                    class: "u-picker__view__column"
                  }, [
                    $options.testArray(item) ? (vue.openBlock(true), vue.createElementBlock(
                      vue.Fragment,
                      { key: 0 },
                      vue.renderList(item, (item1, index1) => {
                        return vue.openBlock(), vue.createElementBlock(
                          "view",
                          {
                            class: "u-picker__view__column__item u-line-1",
                            key: index1,
                            style: vue.normalizeStyle({
                              height: $options.addUnit(_ctx.itemHeight),
                              lineHeight: $options.addUnit(_ctx.itemHeight),
                              fontWeight: index1 === $data.innerIndex[index2] ? "bold" : "normal",
                              display: "block"
                            })
                          },
                          vue.toDisplayString($options.getItemText(item1)),
                          5
                          /* TEXT, STYLE */
                        );
                      }),
                      128
                      /* KEYED_FRAGMENT */
                    )) : vue.createCommentVNode("v-if", true)
                  ]);
                }),
                128
                /* KEYED_FRAGMENT */
              ))
            ], 44, ["indicatorStyle", "value", "immediateChange"]),
            _ctx.loading ? (vue.openBlock(), vue.createElementBlock("view", {
              key: 1,
              class: "u-picker--loading"
            }, [
              vue.createVNode(_component_u_loading_icon, { mode: "circle" })
            ])) : vue.createCommentVNode("v-if", true)
          ])
        ]),
        _: 3
        /* FORWARDED */
      }, 8, ["show", "mode", "onClose"])
    ]);
  }
  const __easycom_5 = /* @__PURE__ */ _export_sfc(_sfc_main$10, [["render", _sfc_render$$], ["__scopeId", "data-v-91b05052"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-picker/u-picker.vue"]]);
  const _sfc_main$$ = {
    __name: "AreaPicker",
    props: {
      value: {
        type: Array,
        default: []
      },
      placeholder: {
        type: String,
        default: "请选择居住地"
      },
      suffixIcon: {
        type: String,
        default: "arrow-right"
      }
    },
    emits: ["update:value"],
    setup(__props, { expose: __expose, emit: __emit }) {
      __expose();
      const props2 = __props;
      const emits = __emit;
      const uPickerRef = vue.ref("");
      const state = vue.reactive({
        areaShow: false,
        loading: false,
        address: "",
        areaColumns: [],
        async openPicker() {
          formatAppLog("log", "at components/AreaPicker.vue:39", props2.suffixIcon);
          state.areaShow = true;
          const res = await uni.Request.getDistrict({
            districtCode: 86
          });
          if (res.retCode == "000") {
            const {
              retCode,
              result
            } = await uni.Request.getSubDistrict({
              districtCode: res.result[0].districtCode
            });
            if (retCode == "000") {
              res.result.forEach((item) => {
                item.id = item.districtCode;
                item.label = item.districtName;
              });
              result.forEach((item) => {
                item.id = item.districtCode;
                item.label = item.districtName;
                item.children.forEach((subItem) => {
                  subItem.id = subItem.districtCode;
                  subItem.label = subItem.districtName;
                });
              });
              state.areaColumns = [res.result, result, result[0].children];
            }
          }
        },
        async changeHandler(e) {
          const {
            columnIndex,
            index: index2,
            value: value2
          } = e;
          if (columnIndex == "0") {
            state.loading = true;
            const {
              retCode,
              result
            } = await uni.Request.getSubDistrict({
              districtCode: value2[0].districtCode
            });
            if (retCode == "000") {
              result.forEach((item) => {
                item.id = item.districtCode;
                item.label = item.districtName;
                item.children.forEach((subItem) => {
                  subItem.id = subItem.districtCode;
                  subItem.label = subItem.districtName;
                });
              });
              uPickerRef.value.setColumnValues(1, result);
              uPickerRef.value.setColumnValues(2, result[0].children);
              state.loading = false;
            }
          } else if (columnIndex == "1") {
            state.loading = true;
            const {
              retCode,
              result
            } = await uni.Request.getDistrict({
              districtCode: value2[1].districtCode
            });
            if (retCode == "000") {
              result.forEach((item) => {
                item.id = item.districtCode;
                item.label = item.districtName;
              });
              uPickerRef.value.setColumnValues(2, result);
              state.loading = false;
            }
          }
        },
        selectArea(e) {
          state.address = e.value.reduce((acc, cur) => {
            if (acc)
              return acc + "/" + cur.districtName;
            else
              return acc + cur.districtName;
          }, "");
          state.areaShow = false;
          emits("update:value", e.value);
          emits("onSelect", e);
          formatAppLog("log", "at components/AreaPicker.vue:121", e);
        }
      });
      const __returned__ = { props: props2, emits, uPickerRef, state, reactive: vue.reactive, ref: vue.ref, watch: vue.watch };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$_(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_input = resolveEasycom(vue.resolveDynamicComponent("up-input"), __easycom_0$4);
    const _component_up_picker = resolveEasycom(vue.resolveDynamicComponent("up-picker"), __easycom_5);
    return vue.openBlock(), vue.createElementBlock("view", {
      class: "flex-1",
      onClick: _cache[2] || (_cache[2] = (...args) => $setup.state.openPicker && $setup.state.openPicker(...args))
    }, [
      vue.createVNode(_component_up_input, {
        modelValue: $setup.state.address,
        "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.state.address = $event),
        border: "bottom",
        placeholder: $props.placeholder,
        suffixIcon: $props.suffixIcon,
        readonly: "",
        style: { "pointer-events": "none" }
      }, null, 8, ["modelValue", "placeholder", "suffixIcon"]),
      vue.createVNode(_component_up_picker, {
        show: $setup.state.areaShow,
        ref: "uPickerRef",
        columns: $setup.state.areaColumns,
        loading: $setup.state.loading,
        keyName: "label",
        onCancel: _cache[1] || (_cache[1] = ($event) => $setup.state.areaShow = false),
        onConfirm: $setup.state.selectArea,
        onChange: $setup.state.changeHandler
      }, null, 8, ["show", "columns", "loading", "onConfirm", "onChange"])
    ]);
  }
  const AreaPicker = /* @__PURE__ */ _export_sfc(_sfc_main$$, [["render", _sfc_render$_], ["__file", "C:/Users/25576/Desktop/code/ds-move/components/AreaPicker.vue"]]);
  const _sfc_main$_ = {
    __name: "register",
    setup(__props, { expose: __expose }) {
      __expose();
      const h5FaceVerifyPlugin = requireNativePlugin("DC-WBH5FaceVerifyService");
      const formRef = vue.ref(null);
      const form = vue.reactive({
        userPhone: "",
        smsVerifyCode: "",
        userPassword: "",
        confirmPassword: "",
        nickName: "",
        address: [],
        idNumber: "",
        avatar: "",
        sex: "",
        sexName: "",
        faceAddress: ""
      });
      const state = vue.reactive({
        current: "0",
        password: true,
        cpassword: true,
        sexShow: false,
        columns: [
          [{
            label: "男",
            id: "1"
          }, {
            label: "女",
            id: "0"
          }]
        ]
      });
      const rules2 = vue.computed(() => {
        return {
          userPhone: [
            {
              type: "string",
              required: true,
              message: "请输入手机号",
              trigger: ["blur", "change"]
            },
            {
              message: "手机号码不正确",
              pattern: matchMobile,
              trigger: ["blur", "change"]
            }
          ],
          smsVerifyCode: [{
            type: "string",
            required: true,
            min: 6,
            message: "请输入六位验证码",
            trigger: ["blur", "change"]
          }],
          userPassword: [
            {
              type: "string",
              required: true,
              message: "请输入密码",
              trigger: ["blur", "change"]
            },
            {
              type: "string",
              message: "密码不正确",
              pattern: matchPassword,
              trigger: ["blur", "change"]
            }
          ],
          nickName: [{
            type: "string",
            required: true,
            message: "请输入姓名",
            trigger: ["blur", "change"]
          }],
          sexName: [{
            type: "string",
            required: true,
            message: "请选择性别",
            trigger: ["blur", "change"]
          }],
          idNumber: [
            {
              type: "number",
              required: true,
              message: "请输入身份证号",
              trigger: ["blur", "change"]
            },
            {
              message: "身份证号不正确",
              pattern: matchIdNumber,
              trigger: ["blur", "change"]
            }
          ],
          confirmPassword: [
            {
              type: "string",
              required: true,
              message: "请输入确认密码",
              trigger: ["blur", "change"]
            },
            {
              validator: (rule, value3) => {
                if (value3 != form.userPassword)
                  return false;
                else
                  return true;
              },
              message: "两次输入的密码不一致，请重新输入"
            }
          ]
        };
      });
      const onNext = async () => {
        const valid = await formRef.value.validate();
        if (valid) {
          if (state.current == "0") {
            const res = await uni.Request.checkSmsVerifyCode({
              smsVerifyCode: form.smsVerifyCode,
              userPhone: form.userPhone
            });
            if (res.retCode != "000") {
              return;
            }
          }
          state.current++;
        }
      };
      const selectSex = async (e) => {
        form.sexName = e.value[0].label;
        form.sex = e.value[0].id;
        formRef.value.validateField("sexName");
        state.sexShow = false;
      };
      const getAvatar = (e) => {
        form.avatar = e;
      };
      onLoad((e) => {
        formatAppLog("log", "at pages/login/register.vue:239", 11, e);
      });
      const enterH5FaceVerify = async () => {
        const {
          retCode,
          result
        } = await uni.Request.getFaceCheckLink({
          userPhone: form.userPhone,
          nickName: form.nickName,
          idNumber: form.idNumber
        });
        if (retCode == "000") {
          let orderNo = result.match(/orderNo=([^&]+)&/)[1];
          let url2 = result;
          formatAppLog("log", "at pages/login/register.vue:253", url2);
          let thirdurl = "http://se.rohest.cn";
          await h5FaceVerifyPlugin.startH5FaceVerify({
            h5faceurl: url2,
            h5thirdurl: thirdurl
          }, (result2) => {
            formatAppLog("log", "at pages/login/register.vue:259", result2, "H5刷脸后跳转到thirdurl所在h5页面的回调");
            h5FaceVerifyPlugin.destroyH5Activity(null);
            uni.Request.queryFacialVerificationResults({
              userPhone: form.userPhone,
              orderNo,
              getFile: "2"
            }).then((res) => {
              form.faceAddress = res.result;
              formatAppLog("log", "at pages/login/register.vue:267", res);
            });
          }, (result2) => {
            formatAppLog("log", "at pages/login/register.vue:273", result2, "自定义回调");
          });
        }
      };
      const onSubmit = async () => {
        const valid = await formRef.value.validate();
        if (valid) {
          form.provinceCode = form.address[0].districtCode;
          form.cityCode = form.address[1].districtCode;
          form.areaCode = form.address[2].districtCode;
          await uni.Request.register({
            ...form
          });
          uni.reLaunch({
            url: "/pages/login/index"
          });
          uni.showToast({
            title: "注册成功",
            icon: "none"
          });
        }
      };
      const tips = vue.ref("");
      const value2 = vue.ref("");
      const uCodeRef = vue.ref(null);
      const codeChange = (text) => {
        tips.value = text;
      };
      const getCode = async () => {
        await formRef.value.validateField("userPhone", async (res) => {
          if (!res.length)
            if (uCodeRef.value.canGetCode) {
              const res2 = await uni.Request.sendSmsCheck({
                userPhone: form.userPhone,
                userType: "5",
                smsCheckType: "1"
              });
              if (res2.retCode == "000") {
                const res3 = await uni.Request.getSmsVerifyCode({
                  userPhone: form.userPhone
                });
                if (res3.retCode == "000") {
                  uni.$u.toast("验证码已发送");
                  uCodeRef.value.start();
                }
              }
            } else {
              uni.$u.toast("倒计时结束后再发送");
            }
        });
      };
      const __returned__ = { h5FaceVerifyPlugin, formRef, form, state, rules: rules2, onNext, selectSex, getAvatar, enterH5FaceVerify, onSubmit, tips, value: value2, uCodeRef, codeChange, getCode, get matchMobile() {
        return matchMobile;
      }, get matchPassword() {
        return matchPassword;
      }, get matchIdNumber() {
        return matchIdNumber;
      }, get AreaPicker() {
        return AreaPicker;
      }, get UploadAvatar() {
        return UploadAvatar;
      }, get onLoad() {
        return onLoad;
      }, reactive: vue.reactive, ref: vue.ref, computed: vue.computed };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$Z(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_steps_item = resolveEasycom(vue.resolveDynamicComponent("up-steps-item"), __easycom_3$2);
    const _component_up_steps = resolveEasycom(vue.resolveDynamicComponent("up-steps"), __easycom_4$1);
    const _component_up_input = resolveEasycom(vue.resolveDynamicComponent("up-input"), __easycom_0$4);
    const _component_up_form_item = resolveEasycom(vue.resolveDynamicComponent("up-form-item"), __easycom_1$5);
    const _component_up_code = resolveEasycom(vue.resolveDynamicComponent("up-code"), __easycom_2$1);
    const _component_up_button = resolveEasycom(vue.resolveDynamicComponent("up-button"), __easycom_5$1);
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    const _component_up_form = resolveEasycom(vue.resolveDynamicComponent("up-form"), __easycom_4$2);
    const _component_up_picker = resolveEasycom(vue.resolveDynamicComponent("up-picker"), __easycom_5);
    return vue.openBlock(), vue.createElementBlock("view", { class: "py-[20px] px-[40px]" }, [
      vue.createElementVNode("view", { class: "mb-[20px]" }, [
        vue.createVNode(_component_up_steps, {
          current: $setup.state.current
        }, {
          default: vue.withCtx(() => [
            vue.createVNode(_component_up_steps_item, { title: "手机验证" }),
            vue.createVNode(_component_up_steps_item, { title: "设置密码" }),
            vue.createVNode(_component_up_steps_item, { title: "完善信息" })
          ]),
          _: 1
          /* STABLE */
        }, 8, ["current"])
      ]),
      vue.createVNode(_component_up_form, {
        model: $setup.form,
        rules: $setup.rules,
        ref: "formRef",
        labelPosition: "top",
        labelWidth: "200"
      }, {
        default: vue.withCtx(() => [
          $setup.state.current == "0" ? (vue.openBlock(), vue.createBlock(_component_up_form_item, {
            key: 0,
            label: "手机号",
            prop: "userPhone",
            borderBottom: "",
            required: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode(_component_up_input, {
                modelValue: $setup.form.userPhone,
                "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.form.userPhone = $event),
                border: "bottom",
                type: "number",
                maxlength: "11",
                placeholder: "请输入手机号"
              }, null, 8, ["modelValue"])
            ]),
            _: 1
            /* STABLE */
          })) : vue.createCommentVNode("v-if", true),
          $setup.state.current == "0" ? (vue.openBlock(), vue.createBlock(_component_up_form_item, {
            key: 1,
            label: "验证码",
            prop: "smsVerifyCode",
            borderBottom: "",
            required: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode(_component_up_input, {
                modelValue: $setup.form.smsVerifyCode,
                "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => $setup.form.smsVerifyCode = $event),
                border: "bottom",
                type: "number",
                placeholder: "请输入验证码",
                maxlength: "6"
              }, {
                suffix: vue.withCtx(() => [
                  vue.createVNode(
                    _component_up_code,
                    {
                      seconds: 60,
                      ref: "uCodeRef",
                      onChange: $setup.codeChange
                    },
                    null,
                    512
                    /* NEED_PATCH */
                  ),
                  vue.createVNode(_component_up_button, {
                    plain: "",
                    onClick: $setup.getCode,
                    text: $setup.tips,
                    type: "primary",
                    size: "mini"
                  }, null, 8, ["text"])
                ]),
                _: 1
                /* STABLE */
              }, 8, ["modelValue"])
            ]),
            _: 1
            /* STABLE */
          })) : vue.createCommentVNode("v-if", true),
          $setup.state.current == "1" ? (vue.openBlock(), vue.createBlock(_component_up_form_item, {
            key: 2,
            label: "登录密码",
            prop: "userPassword",
            borderBottom: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode(_component_up_input, {
                modelValue: $setup.form.userPassword,
                "onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => $setup.form.userPassword = $event),
                border: "bottom",
                password: $setup.state.password,
                placeholder: "密码长度8位须包含数字、字母、字符组合",
                maxlength: "8"
              }, vue.createSlots({
                _: 2
                /* DYNAMIC */
              }, [
                $setup.form.userPassword ? {
                  name: "suffix",
                  fn: vue.withCtx(() => [
                    !$setup.state.password ? (vue.openBlock(), vue.createBlock(_component_u_icon, {
                      key: 0,
                      name: "eye",
                      size: "20",
                      onClick: _cache[2] || (_cache[2] = ($event) => $setup.state.password = !$setup.state.password)
                    })) : vue.createCommentVNode("v-if", true),
                    $setup.state.password ? (vue.openBlock(), vue.createBlock(_component_u_icon, {
                      key: 1,
                      name: "eye-off",
                      size: "20",
                      onClick: _cache[3] || (_cache[3] = ($event) => $setup.state.password = !$setup.state.password)
                    })) : vue.createCommentVNode("v-if", true)
                  ]),
                  key: "0"
                } : void 0
              ]), 1032, ["modelValue", "password"])
            ]),
            _: 1
            /* STABLE */
          })) : vue.createCommentVNode("v-if", true),
          $setup.state.current == "1" ? (vue.openBlock(), vue.createBlock(_component_up_form_item, {
            key: 3,
            label: "确认密码",
            prop: "confirmPassword",
            borderBottom: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode(_component_up_input, {
                modelValue: $setup.form.confirmPassword,
                "onUpdate:modelValue": _cache[7] || (_cache[7] = ($event) => $setup.form.confirmPassword = $event),
                border: "bottom",
                password: $setup.state.cpassword,
                placeholder: "请输入确认密码",
                maxlength: "8"
              }, vue.createSlots({
                _: 2
                /* DYNAMIC */
              }, [
                $setup.form.confirmPassword ? {
                  name: "suffix",
                  fn: vue.withCtx(() => [
                    !$setup.state.cpassword ? (vue.openBlock(), vue.createBlock(_component_u_icon, {
                      key: 0,
                      name: "eye",
                      size: "20",
                      onClick: _cache[5] || (_cache[5] = ($event) => $setup.state.cpassword = !$setup.state.cpassword)
                    })) : vue.createCommentVNode("v-if", true),
                    $setup.state.cpassword ? (vue.openBlock(), vue.createBlock(_component_u_icon, {
                      key: 1,
                      name: "eye-off",
                      size: "20",
                      onClick: _cache[6] || (_cache[6] = ($event) => $setup.state.cpassword = !$setup.state.cpassword)
                    })) : vue.createCommentVNode("v-if", true)
                  ]),
                  key: "0"
                } : void 0
              ]), 1032, ["modelValue", "password"])
            ]),
            _: 1
            /* STABLE */
          })) : vue.createCommentVNode("v-if", true),
          $setup.state.current == "2" ? (vue.openBlock(), vue.createElementBlock(
            vue.Fragment,
            { key: 4 },
            [
              vue.createElementVNode("view", { class: "flex flex-col items-center" }, [
                vue.createVNode($setup["UploadAvatar"], {
                  shape: "square",
                  class: "my-[10px]",
                  onUpload: $setup.getAvatar
                }),
                vue.createElementVNode("view", { class: "text-[12px]" }, " 头像图片 ")
              ]),
              vue.createVNode(_component_up_form_item, {
                label: "姓名",
                prop: "nickName",
                borderBottom: "",
                required: ""
              }, {
                default: vue.withCtx(() => [
                  vue.createVNode(_component_up_input, {
                    modelValue: $setup.form.nickName,
                    "onUpdate:modelValue": _cache[8] || (_cache[8] = ($event) => $setup.form.nickName = $event),
                    border: "bottom",
                    maxlength: "20",
                    placeholder: "请输入姓名"
                  }, null, 8, ["modelValue"])
                ]),
                _: 1
                /* STABLE */
              }),
              vue.createVNode(_component_up_form_item, {
                label: "性别",
                prop: "sexName",
                borderBottom: "",
                required: "",
                onClick: _cache[10] || (_cache[10] = ($event) => $setup.state.sexShow = true)
              }, {
                default: vue.withCtx(() => [
                  vue.createVNode(_component_up_input, {
                    modelValue: $setup.form.sexName,
                    "onUpdate:modelValue": _cache[9] || (_cache[9] = ($event) => $setup.form.sexName = $event),
                    border: "bottom",
                    placeholder: "请选择性别",
                    suffixIcon: "arrow-right"
                  }, null, 8, ["modelValue"])
                ]),
                _: 1
                /* STABLE */
              }),
              vue.createVNode(_component_up_form_item, {
                label: "身份证号",
                prop: "idNumber",
                borderBottom: "",
                required: ""
              }, {
                default: vue.withCtx(() => [
                  vue.createVNode(_component_up_input, {
                    modelValue: $setup.form.idNumber,
                    "onUpdate:modelValue": _cache[11] || (_cache[11] = ($event) => $setup.form.idNumber = $event),
                    border: "bottom",
                    type: "number",
                    maxlength: "18",
                    placeholder: "请输入身份证号"
                  }, null, 8, ["modelValue"])
                ]),
                _: 1
                /* STABLE */
              }),
              vue.createVNode(_component_up_form_item, {
                label: "居住地点",
                prop: "address",
                borderBottom: "",
                required: ""
              }, {
                default: vue.withCtx(() => [
                  vue.createVNode($setup["AreaPicker"], {
                    value: $setup.form.address,
                    "onUpdate:value": _cache[12] || (_cache[12] = ($event) => $setup.form.address = $event)
                  }, null, 8, ["value"])
                ]),
                _: 1
                /* STABLE */
              }),
              vue.createVNode(_component_up_form_item, {
                label: "人脸采集",
                prop: "sexName",
                borderBottom: "",
                required: "",
                labelPosition: "left"
              }, {
                default: vue.withCtx(() => [
                  !$setup.form.faceAddress ? (vue.openBlock(), vue.createElementBlock("view", {
                    key: 0,
                    class: "text-[#00aaff]",
                    onClick: $setup.enterH5FaceVerify
                  }, " 开始录入 ")) : (vue.openBlock(), vue.createElementBlock("view", {
                    key: 1,
                    class: "text-[#00aaff]"
                  }, " 录入完成 "))
                ]),
                _: 1
                /* STABLE */
              })
            ],
            64
            /* STABLE_FRAGMENT */
          )) : vue.createCommentVNode("v-if", true)
        ]),
        _: 1
        /* STABLE */
      }, 8, ["model", "rules"]),
      vue.createVNode(_component_up_picker, {
        show: $setup.state.sexShow,
        columns: $setup.state.columns,
        keyName: "label",
        onCancel: _cache[13] || (_cache[13] = ($event) => $setup.state.sexShow = false),
        onConfirm: $setup.selectSex
      }, null, 8, ["show", "columns"]),
      vue.createElementVNode("view", { class: "my-[60px] flex justify-center" }, [
        vue.createElementVNode("view", { class: "w-[250px]" }, [
          $setup.state.current == "2" ? (vue.openBlock(), vue.createBlock(_component_up_button, {
            key: 0,
            type: "primary",
            onClick: $setup.onSubmit,
            shape: "circle"
          }, {
            default: vue.withCtx(() => [
              vue.createTextVNode(" 提交 ")
            ]),
            _: 1
            /* STABLE */
          })) : (vue.openBlock(), vue.createBlock(_component_up_button, {
            key: 1,
            type: "primary",
            onClick: $setup.onNext,
            shape: "circle"
          }, {
            default: vue.withCtx(() => [
              vue.createTextVNode(" 下一步 ")
            ]),
            _: 1
            /* STABLE */
          }))
        ])
      ])
    ]);
  }
  const PagesLoginRegister = /* @__PURE__ */ _export_sfc(_sfc_main$_, [["render", _sfc_render$Z], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/login/register.vue"]]);
  const _sfc_main$Z = {
    __name: "forget",
    setup(__props, { expose: __expose }) {
      __expose();
      const userStore = useUserStore();
      const formRef = vue.ref(null);
      const form = vue.reactive({
        userPhone: "",
        smsVerifyCode: "",
        userPassword: "",
        confirmPassword: ""
      });
      const state = vue.reactive({
        current: "0",
        password: true,
        cpassword: true
      });
      const rules2 = vue.computed(() => {
        return {
          userPhone: [
            {
              type: "string",
              required: true,
              message: "请输入用户名/手机号",
              trigger: ["blur", "change"]
            },
            {
              message: "手机号码不正确",
              pattern: matchMobile
            }
          ],
          smsVerifyCode: [{
            type: "string",
            required: true,
            min: 6,
            message: "请输入六位验证码",
            trigger: ["blur", "change"]
          }],
          userPassword: [
            {
              type: "string",
              required: true,
              message: "请输入密码",
              trigger: ["blur", "change"]
            },
            {
              type: "string",
              message: "密码不正确",
              pattern: matchPassword
            }
          ],
          confirmPassword: [
            {
              type: "string",
              required: true,
              message: "请输入确认密码",
              trigger: ["blur", "change"]
            },
            {
              validator: (rule, value3) => {
                if (value3 != form.userPassword)
                  return false;
                else
                  return true;
              },
              message: "两次输入的密码不一致，请重新输入"
            }
          ]
        };
      });
      const onNext = async () => {
        const valid = await formRef.value.validate();
        if (valid) {
          const res = await uni.Request.checkSmsVerifyCode({
            smsVerifyCode: form.smsVerifyCode,
            userPhone: form.userPhone
          });
          if (res.retCode != "000") {
            return;
          }
          state.current++;
        }
      };
      const onSubmit = async () => {
        const valid = await formRef.value.validate();
        if (valid) {
          const {
            retCode,
            result
          } = await uni.Request.forgotPassword({
            ...form,
            userType: userStore.userInfo.type
          });
          if (retCode == "000") {
            uni.reLaunch({
              url: "/pages/login/index"
            });
            uni.showToast({
              title: "设置密码成功",
              icon: "none"
            });
          }
        }
      };
      const tips = vue.ref("");
      const value2 = vue.ref("");
      const uCodeRef = vue.ref(null);
      const codeChange = (text) => {
        tips.value = text;
      };
      const getCode = async () => {
        await formRef.value.validateField("userPhone", async (res) => {
          if (!res.length)
            if (uCodeRef.value.canGetCode) {
              const res2 = await uni.Request.sendSmsCheck({
                userPhone: form.userPhone,
                userType: userStore.userInfo.type,
                smsCheckType: "0"
              });
              if (res2.retCode == "000") {
                const res3 = await uni.Request.getSmsVerifyCode({
                  userPhone: form.userPhone
                });
                if (res3.retCode == "000") {
                  uni.$u.toast("验证码已发送");
                  uCodeRef.value.start();
                }
              }
            } else {
              uni.$u.toast("倒计时结束后再发送");
            }
        });
      };
      const __returned__ = { userStore, formRef, form, state, rules: rules2, onNext, onSubmit, tips, value: value2, uCodeRef, codeChange, getCode, get matchMobile() {
        return matchMobile;
      }, get matchPassword() {
        return matchPassword;
      }, reactive: vue.reactive, ref: vue.ref, computed: vue.computed, get useUserStore() {
        return useUserStore;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$Y(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_steps_item = resolveEasycom(vue.resolveDynamicComponent("up-steps-item"), __easycom_3$2);
    const _component_up_steps = resolveEasycom(vue.resolveDynamicComponent("up-steps"), __easycom_4$1);
    const _component_up_input = resolveEasycom(vue.resolveDynamicComponent("up-input"), __easycom_0$4);
    const _component_up_form_item = resolveEasycom(vue.resolveDynamicComponent("up-form-item"), __easycom_1$5);
    const _component_up_code = resolveEasycom(vue.resolveDynamicComponent("up-code"), __easycom_2$1);
    const _component_up_button = resolveEasycom(vue.resolveDynamicComponent("up-button"), __easycom_5$1);
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    const _component_up_form = resolveEasycom(vue.resolveDynamicComponent("up-form"), __easycom_4$2);
    return vue.openBlock(), vue.createElementBlock("view", { class: "py-[20px] px-[40px]" }, [
      vue.createElementVNode("view", { class: "mb-[20px]" }, [
        vue.createVNode(_component_up_steps, {
          current: $setup.state.current
        }, {
          default: vue.withCtx(() => [
            vue.createVNode(_component_up_steps_item, { title: "手机验证" }),
            vue.createVNode(_component_up_steps_item, { title: "设置密码" })
          ]),
          _: 1
          /* STABLE */
        }, 8, ["current"])
      ]),
      vue.createVNode(_component_up_form, {
        model: $setup.form,
        rules: $setup.rules,
        ref: "formRef",
        labelPosition: "top",
        labelWidth: "200"
      }, {
        default: vue.withCtx(() => [
          $setup.state.current == "0" ? (vue.openBlock(), vue.createBlock(_component_up_form_item, {
            key: 0,
            label: "手机号",
            prop: "userPhone",
            borderBottom: "",
            required: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode(_component_up_input, {
                modelValue: $setup.form.userPhone,
                "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.form.userPhone = $event),
                border: "bottom",
                type: "number",
                maxlength: "11",
                placeholder: "请输入手机号"
              }, null, 8, ["modelValue"])
            ]),
            _: 1
            /* STABLE */
          })) : vue.createCommentVNode("v-if", true),
          $setup.state.current == "0" ? (vue.openBlock(), vue.createBlock(_component_up_form_item, {
            key: 1,
            label: "验证码",
            prop: "smsVerifyCode",
            borderBottom: "",
            required: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode(_component_up_input, {
                modelValue: $setup.form.smsVerifyCode,
                "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => $setup.form.smsVerifyCode = $event),
                border: "bottom",
                type: "number",
                placeholder: "请输入验证码",
                maxlength: "6"
              }, {
                suffix: vue.withCtx(() => [
                  vue.createVNode(
                    _component_up_code,
                    {
                      seconds: 60,
                      ref: "uCodeRef",
                      onChange: $setup.codeChange
                    },
                    null,
                    512
                    /* NEED_PATCH */
                  ),
                  vue.createVNode(_component_up_button, {
                    plain: "",
                    onClick: $setup.getCode,
                    text: $setup.tips,
                    type: "primary",
                    size: "mini"
                  }, null, 8, ["text"])
                ]),
                _: 1
                /* STABLE */
              }, 8, ["modelValue"])
            ]),
            _: 1
            /* STABLE */
          })) : vue.createCommentVNode("v-if", true),
          $setup.state.current == "1" ? (vue.openBlock(), vue.createBlock(_component_up_form_item, {
            key: 2,
            label: "登录密码",
            prop: "userPassword",
            borderBottom: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode(_component_up_input, {
                modelValue: $setup.form.userPassword,
                "onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => $setup.form.userPassword = $event),
                border: "bottom",
                password: $setup.state.password,
                placeholder: "密码长度8位须包含数字、字母、字符组合",
                maxlength: "8"
              }, vue.createSlots({
                _: 2
                /* DYNAMIC */
              }, [
                $setup.form.userPassword ? {
                  name: "suffix",
                  fn: vue.withCtx(() => [
                    !$setup.state.password ? (vue.openBlock(), vue.createBlock(_component_u_icon, {
                      key: 0,
                      name: "eye",
                      size: "20",
                      onClick: _cache[2] || (_cache[2] = ($event) => $setup.state.password = !$setup.state.password)
                    })) : vue.createCommentVNode("v-if", true),
                    $setup.state.password ? (vue.openBlock(), vue.createBlock(_component_u_icon, {
                      key: 1,
                      name: "eye-off",
                      size: "20",
                      onClick: _cache[3] || (_cache[3] = ($event) => $setup.state.password = !$setup.state.password)
                    })) : vue.createCommentVNode("v-if", true)
                  ]),
                  key: "0"
                } : void 0
              ]), 1032, ["modelValue", "password"])
            ]),
            _: 1
            /* STABLE */
          })) : vue.createCommentVNode("v-if", true),
          $setup.state.current == "1" ? (vue.openBlock(), vue.createBlock(_component_up_form_item, {
            key: 3,
            label: "确认密码",
            prop: "confirmPassword",
            borderBottom: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode(_component_up_input, {
                modelValue: $setup.form.confirmPassword,
                "onUpdate:modelValue": _cache[7] || (_cache[7] = ($event) => $setup.form.confirmPassword = $event),
                border: "bottom",
                password: $setup.state.cpassword,
                placeholder: "请输入确认密码",
                maxlength: "8"
              }, vue.createSlots({
                _: 2
                /* DYNAMIC */
              }, [
                $setup.form.confirmPassword ? {
                  name: "suffix",
                  fn: vue.withCtx(() => [
                    !$setup.state.cpassword ? (vue.openBlock(), vue.createBlock(_component_u_icon, {
                      key: 0,
                      name: "eye",
                      size: "20",
                      onClick: _cache[5] || (_cache[5] = ($event) => $setup.state.cpassword = !$setup.state.cpassword)
                    })) : vue.createCommentVNode("v-if", true),
                    $setup.state.cpassword ? (vue.openBlock(), vue.createBlock(_component_u_icon, {
                      key: 1,
                      name: "eye-off",
                      size: "20",
                      onClick: _cache[6] || (_cache[6] = ($event) => $setup.state.cpassword = !$setup.state.cpassword)
                    })) : vue.createCommentVNode("v-if", true)
                  ]),
                  key: "0"
                } : void 0
              ]), 1032, ["modelValue", "password"])
            ]),
            _: 1
            /* STABLE */
          })) : vue.createCommentVNode("v-if", true)
        ]),
        _: 1
        /* STABLE */
      }, 8, ["model", "rules"]),
      vue.createElementVNode("view", { class: "my-[60px] flex justify-center" }, [
        vue.createElementVNode("view", { class: "w-[250px]" }, [
          $setup.state.current == "1" ? (vue.openBlock(), vue.createBlock(_component_up_button, {
            key: 0,
            type: "primary",
            onClick: $setup.onSubmit,
            shape: "circle"
          }, {
            default: vue.withCtx(() => [
              vue.createTextVNode(" 提交 ")
            ]),
            _: 1
            /* STABLE */
          })) : (vue.openBlock(), vue.createBlock(_component_up_button, {
            key: 1,
            type: "primary",
            onClick: $setup.onNext,
            shape: "circle"
          }, {
            default: vue.withCtx(() => [
              vue.createTextVNode(" 下一步 ")
            ]),
            _: 1
            /* STABLE */
          }))
        ])
      ])
    ]);
  }
  const PagesLoginForget = /* @__PURE__ */ _export_sfc(_sfc_main$Z, [["render", _sfc_render$Y], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/login/forget.vue"]]);
  const _sfc_main$Y = {
    __name: "changePhone",
    setup(__props, { expose: __expose }) {
      __expose();
      const globalStore = useGlobalStore();
      const userStore = useUserStore();
      const formRef = vue.ref(null);
      const form = vue.reactive({
        userPhone: "",
        smsVerifyCode: ""
      });
      const rules2 = vue.computed(() => {
        return {
          userPhone: [
            {
              type: "string",
              required: true,
              message: "请输入变更后的手机号",
              trigger: ["blur", "change"]
            },
            {
              message: "手机号码不正确",
              pattern: matchMobile
            },
            {
              validator: (rule, value3) => {
                if (value3 == userStore.userInfo.userPhone)
                  return false;
                else
                  return true;
              },
              message: "与原手机号一致，请重新输入"
            }
          ],
          smsVerifyCode: [{
            type: "string",
            required: true,
            min: 6,
            message: "请输入六位验证码",
            trigger: ["blur", "change"]
          }]
        };
      });
      const onSubmit = async () => {
        const valid = await formRef.value.validate();
        if (valid) {
          const {
            retCode,
            retMessage
          } = await uni.Request.updateUserPhone(form);
          if (retCode == "000") {
            let res = await userStore.Logout();
            if (res)
              globalStore.setGlobalState("selectTab", "0");
          }
        }
      };
      const tips = vue.ref("");
      const value2 = vue.ref("");
      const uCodeRef = vue.ref(null);
      const codeChange = (text) => {
        tips.value = text;
      };
      const getCode = async () => {
        await formRef.value.validateField("userPhone", async (res) => {
          if (!res.length)
            if (uCodeRef.value.canGetCode) {
              const res2 = await uni.Request.sendSmsCheck({
                userPhone: form.userPhone,
                userType: userStore.userInfo.type,
                smsCheckType: "0"
              });
              if (res2.retCode == "000") {
                const res3 = await uni.Request.getSmsVerifyCode({
                  userPhone: form.userPhone
                });
                if (res3.retCode == "000") {
                  uni.$u.toast("验证码已发送");
                  uCodeRef.value.start();
                }
              }
            } else {
              uni.$u.toast("倒计时结束后再发送");
            }
        });
      };
      const __returned__ = { globalStore, userStore, formRef, form, rules: rules2, onSubmit, tips, value: value2, uCodeRef, codeChange, getCode, get matchMobile() {
        return matchMobile;
      }, reactive: vue.reactive, ref: vue.ref, computed: vue.computed, get useUserStore() {
        return useUserStore;
      }, get useGlobalStore() {
        return useGlobalStore;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$X(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_input = resolveEasycom(vue.resolveDynamicComponent("up-input"), __easycom_0$4);
    const _component_up_form_item = resolveEasycom(vue.resolveDynamicComponent("up-form-item"), __easycom_1$5);
    const _component_up_code = resolveEasycom(vue.resolveDynamicComponent("up-code"), __easycom_2$1);
    const _component_up_button = resolveEasycom(vue.resolveDynamicComponent("up-button"), __easycom_5$1);
    const _component_up_form = resolveEasycom(vue.resolveDynamicComponent("up-form"), __easycom_4$2);
    return vue.openBlock(), vue.createElementBlock("view", { class: "px-[20px] mt-[40px]" }, [
      vue.createVNode(_component_up_form, {
        labelPosition: "left",
        model: $setup.form,
        rules: $setup.rules,
        ref: "formRef"
      }, {
        default: vue.withCtx(() => [
          vue.createVNode(_component_up_form_item, {
            label: "",
            prop: "userPhone",
            borderBottom: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode(_component_up_input, {
                modelValue: $setup.form.userPhone,
                "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.form.userPhone = $event),
                type: "number",
                border: "bottom",
                prefixIcon: "account",
                maxlength: "11",
                placeholder: "变更后的手机号"
              }, null, 8, ["modelValue"])
            ]),
            _: 1
            /* STABLE */
          }),
          vue.createVNode(_component_up_form_item, {
            label: "",
            prop: "smsVerifyCode",
            borderBottom: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode(_component_up_input, {
                modelValue: $setup.form.smsVerifyCode,
                "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => $setup.form.smsVerifyCode = $event),
                border: "bottom",
                prefixIcon: "email",
                placeholder: "短信验证码",
                maxlength: "6"
              }, {
                suffix: vue.withCtx(() => [
                  vue.createVNode(
                    _component_up_code,
                    {
                      seconds: 60,
                      ref: "uCodeRef",
                      onChange: $setup.codeChange
                    },
                    null,
                    512
                    /* NEED_PATCH */
                  ),
                  vue.createVNode(_component_up_button, {
                    plain: "",
                    onClick: $setup.getCode,
                    text: $setup.tips,
                    type: "primary",
                    size: "mini"
                  }, null, 8, ["text"])
                ]),
                _: 1
                /* STABLE */
              }, 8, ["modelValue"])
            ]),
            _: 1
            /* STABLE */
          })
        ]),
        _: 1
        /* STABLE */
      }, 8, ["model", "rules"]),
      vue.createElementVNode("view", { class: "my-[60px] flex justify-center" }, [
        vue.createElementVNode("view", { class: "w-[250px]" }, [
          vue.createVNode(_component_up_button, {
            type: "primary",
            onClick: $setup.onSubmit,
            shape: "circle"
          }, {
            default: vue.withCtx(() => [
              vue.createTextVNode(" 提交 ")
            ]),
            _: 1
            /* STABLE */
          })
        ])
      ])
    ]);
  }
  const PagesMyChangePhone = /* @__PURE__ */ _export_sfc(_sfc_main$Y, [["render", _sfc_render$X], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/my/changePhone.vue"]]);
  const props$a = defineMixin({
    props: {
      // 搜索框形状，round-圆形，square-方形
      shape: {
        type: String,
        default: () => props$C.search.shape
      },
      // 搜索框背景色，默认值#f2f2f2
      bgColor: {
        type: String,
        default: () => props$C.search.bgColor
      },
      // 占位提示文字
      placeholder: {
        type: String,
        default: () => props$C.search.placeholder
      },
      // 是否启用清除控件
      clearabled: {
        type: Boolean,
        default: () => props$C.search.clearabled
      },
      // 是否自动聚焦
      focus: {
        type: Boolean,
        default: () => props$C.search.focus
      },
      // 是否在搜索框右侧显示取消按钮
      showAction: {
        type: Boolean,
        default: () => props$C.search.showAction
      },
      // 右边控件的样式
      actionStyle: {
        type: Object,
        default: () => props$C.search.actionStyle
      },
      // 取消按钮文字
      actionText: {
        type: String,
        default: () => props$C.search.actionText
      },
      // 输入框内容对齐方式，可选值为 left|center|right
      inputAlign: {
        type: String,
        default: () => props$C.search.inputAlign
      },
      // input输入框的样式，可以定义文字颜色，大小等，对象形式
      inputStyle: {
        type: Object,
        default: () => props$C.search.inputStyle
      },
      // 是否启用输入框
      disabled: {
        type: Boolean,
        default: () => props$C.search.disabled
      },
      // 边框颜色
      borderColor: {
        type: String,
        default: () => props$C.search.borderColor
      },
      // 搜索图标的颜色，默认同输入框字体颜色
      searchIconColor: {
        type: String,
        default: () => props$C.search.searchIconColor
      },
      // 输入框字体颜色
      color: {
        type: String,
        default: () => props$C.search.color
      },
      // placeholder的颜色
      placeholderColor: {
        type: String,
        default: () => props$C.search.placeholderColor
      },
      // 左边输入框的图标，可以为uView图标名称或图片路径
      searchIcon: {
        type: String,
        default: () => props$C.search.searchIcon
      },
      searchIconSize: {
        type: [Number, String],
        default: () => props$C.search.searchIconSize
      },
      // 组件与其他上下左右元素之间的距离，带单位的字符串形式，如"30px"、"30px 20px"等写法
      margin: {
        type: String,
        default: () => props$C.search.margin
      },
      // 开启showAction时，是否在input获取焦点时才显示
      animation: {
        type: Boolean,
        default: () => props$C.search.animation
      },
      // 输入框的初始化内容
      modelValue: {
        type: String,
        default: () => props$C.search.value
      },
      value: {
        type: String,
        default: () => props$C.search.value
      },
      // 输入框最大能输入的长度，-1为不限制长度(来自uniapp文档)
      maxlength: {
        type: [String, Number],
        default: () => props$C.search.maxlength
      },
      // 搜索框高度，单位px
      height: {
        type: [String, Number],
        default: () => props$C.search.height
      },
      // 搜索框左侧文本
      label: {
        type: [String, Number, null],
        default: () => props$C.search.label
      },
      // 键盘弹起时，是否自动上推页面	
      adjustPosition: {
        type: Boolean,
        default: () => true
      },
      // 键盘收起时，是否自动失去焦点	
      autoBlur: {
        type: Boolean,
        default: () => false
      }
    }
  });
  const _sfc_main$X = {
    name: "u-search",
    mixins: [mpMixin, mixin, props$a],
    data() {
      return {
        keyword: "",
        showClear: false,
        // 是否显示右边的清除图标
        show: false,
        // 标记input当前状态是否处于聚焦中，如果是，才会显示右侧的清除控件
        focused: this.focus
        // 绑定输入框的值
        // inputValue: this.value
      };
    },
    watch: {
      keyword(nVal) {
        this.$emit("update:modelValue", nVal);
        this.$emit("change", nVal);
      },
      modelValue: {
        immediate: true,
        handler(nVal) {
          this.keyword = nVal;
        }
      }
    },
    computed: {
      showActionBtn() {
        return !this.animation && this.showAction;
      }
    },
    emits: ["clear", "search", "custom", "focus", "blur", "click", "clickIcon", "update:modelValue", "change"],
    methods: {
      addStyle,
      addUnit,
      // 目前HX2.6.9 v-model双向绑定无效，故监听input事件获取输入框内容的变化
      inputChange(e) {
        this.keyword = e.detail.value;
      },
      // 清空输入
      // 也可以作为用户通过this.$refs形式调用清空输入框内容
      clear() {
        this.keyword = "";
        this.$nextTick(() => {
          this.$emit("clear");
        });
      },
      // 确定搜索
      search(e) {
        this.$emit("search", e.detail.value);
        try {
          uni.hideKeyboard();
        } catch (e2) {
        }
      },
      // 点击右边自定义按钮的事件
      custom() {
        this.$emit("custom", this.keyword);
        try {
          uni.hideKeyboard();
        } catch (e) {
        }
      },
      // 获取焦点
      getFocus() {
        this.focused = true;
        if (this.animation && this.showAction)
          this.show = true;
        this.$emit("focus", this.keyword);
      },
      // 失去焦点
      blur() {
        setTimeout(() => {
          this.focused = false;
        }, 100);
        this.show = false;
        this.$emit("blur", this.keyword);
      },
      // 点击搜索框，只有disabled=true时才发出事件，因为禁止了输入，意味着是想跳转真正的搜索页
      clickHandler() {
        if (this.disabled)
          this.$emit("click");
      },
      // 点击左边图标
      clickIcon(e) {
        this.$emit("clickIcon", this.keyword);
        try {
          uni.hideKeyboard();
        } catch (e2) {
        }
      }
    }
  };
  function _sfc_render$W(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    return vue.openBlock(), vue.createElementBlock(
      "view",
      {
        class: "u-search",
        onClick: _cache[6] || (_cache[6] = (...args) => $options.clickHandler && $options.clickHandler(...args)),
        style: vue.normalizeStyle([{
          margin: _ctx.margin
        }, $options.addStyle(_ctx.customStyle)])
      },
      [
        vue.createElementVNode(
          "view",
          {
            class: "u-search__content",
            style: vue.normalizeStyle({
              backgroundColor: _ctx.bgColor,
              borderRadius: _ctx.shape == "round" ? "100px" : "4px",
              borderColor: _ctx.borderColor
            })
          },
          [
            _ctx.$slots.label || _ctx.label !== null ? vue.renderSlot(_ctx.$slots, "label", { key: 0 }, () => [
              vue.createElementVNode(
                "text",
                { class: "u-search__content__label" },
                vue.toDisplayString(_ctx.label),
                1
                /* TEXT */
              )
            ], true) : vue.createCommentVNode("v-if", true),
            vue.createElementVNode("view", { class: "u-search__content__icon" }, [
              vue.createVNode(_component_u_icon, {
                onClick: $options.clickIcon,
                size: _ctx.searchIconSize,
                name: _ctx.searchIcon,
                color: _ctx.searchIconColor ? _ctx.searchIconColor : _ctx.color
              }, null, 8, ["onClick", "size", "name", "color"])
            ]),
            vue.createElementVNode("input", {
              "confirm-type": "search",
              onBlur: _cache[0] || (_cache[0] = (...args) => $options.blur && $options.blur(...args)),
              value: $data.keyword,
              onConfirm: _cache[1] || (_cache[1] = (...args) => $options.search && $options.search(...args)),
              onInput: _cache[2] || (_cache[2] = (...args) => $options.inputChange && $options.inputChange(...args)),
              disabled: _ctx.disabled,
              onFocus: _cache[3] || (_cache[3] = (...args) => $options.getFocus && $options.getFocus(...args)),
              focus: _ctx.focus,
              maxlength: _ctx.maxlength,
              "adjust-position": _ctx.adjustPosition,
              "auto-blur": _ctx.autoBlur,
              "placeholder-class": "u-search__content__input--placeholder",
              placeholder: _ctx.placeholder,
              "placeholder-style": `color: ${_ctx.placeholderColor}`,
              class: "u-search__content__input",
              type: "text",
              style: vue.normalizeStyle([{
                textAlign: _ctx.inputAlign,
                color: _ctx.color,
                backgroundColor: _ctx.bgColor,
                height: $options.addUnit(_ctx.height)
              }, _ctx.inputStyle])
            }, null, 44, ["value", "disabled", "focus", "maxlength", "adjust-position", "auto-blur", "placeholder", "placeholder-style"]),
            $data.keyword && _ctx.clearabled && $data.focused ? (vue.openBlock(), vue.createElementBlock("view", {
              key: 1,
              class: "u-search__content__icon u-search__content__close",
              onClick: _cache[4] || (_cache[4] = (...args) => $options.clear && $options.clear(...args))
            }, [
              vue.createVNode(_component_u_icon, {
                name: "close",
                size: "11",
                color: "#ffffff",
                customStyle: "line-height: 12px"
              })
            ])) : vue.createCommentVNode("v-if", true)
          ],
          4
          /* STYLE */
        ),
        vue.createElementVNode(
          "text",
          {
            style: vue.normalizeStyle([_ctx.actionStyle]),
            class: vue.normalizeClass(["u-search__action", [($options.showActionBtn || $data.show) && "u-search__action--active"]]),
            onClick: _cache[5] || (_cache[5] = vue.withModifiers((...args) => $options.custom && $options.custom(...args), ["stop", "prevent"]))
          },
          vue.toDisplayString(_ctx.actionText),
          7
          /* TEXT, CLASS, STYLE */
        )
      ],
      4
      /* STYLE */
    );
  }
  const __easycom_0$2 = /* @__PURE__ */ _export_sfc(_sfc_main$X, [["render", _sfc_render$W], ["__scopeId", "data-v-e082a34a"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-search/u-search.vue"]]);
  const props$9 = defineMixin({
    props: {
      // 组件状态，loadmore-加载前的状态，loading-加载中的状态，nomore-没有更多的状态
      status: {
        type: String,
        default: () => props$C.loadmore.status
      },
      // 组件背景色
      bgColor: {
        type: String,
        default: () => props$C.loadmore.bgColor
      },
      // 是否显示加载中的图标
      icon: {
        type: Boolean,
        default: () => props$C.loadmore.icon
      },
      // 字体大小
      fontSize: {
        type: [String, Number],
        default: () => props$C.loadmore.fontSize
      },
      // 图标大小
      iconSize: {
        type: [String, Number],
        default: () => props$C.loadmore.iconSize
      },
      // 字体颜色
      color: {
        type: String,
        default: () => props$C.loadmore.color
      },
      // 加载中状态的图标，spinner-花朵状图标，circle-圆圈状，semicircle-半圆
      loadingIcon: {
        type: String,
        default: () => props$C.loadmore.loadingIcon
      },
      // 加载前的提示语
      loadmoreText: {
        type: String,
        default: () => props$C.loadmore.loadmoreText
      },
      // 加载中提示语
      loadingText: {
        type: String,
        default: () => props$C.loadmore.loadingText
      },
      // 没有更多的提示语
      nomoreText: {
        type: String,
        default: () => props$C.loadmore.nomoreText
      },
      // 在“没有更多”状态下，是否显示粗点
      isDot: {
        type: Boolean,
        default: () => props$C.loadmore.isDot
      },
      // 加载中图标的颜色
      iconColor: {
        type: String,
        default: () => props$C.loadmore.iconColor
      },
      // 上边距
      marginTop: {
        type: [String, Number],
        default: () => props$C.loadmore.marginTop
      },
      // 下边距
      marginBottom: {
        type: [String, Number],
        default: () => props$C.loadmore.marginBottom
      },
      // 高度，单位px
      height: {
        type: [String, Number],
        default: () => props$C.loadmore.height
      },
      // 是否显示左边分割线
      line: {
        type: Boolean,
        default: () => props$C.loadmore.line
      },
      // 线条颜色
      lineColor: {
        type: String,
        default: () => props$C.loadmore.lineColor
      },
      // 是否虚线，true-虚线，false-实线
      dashed: {
        type: Boolean,
        default: () => props$C.loadmore.dashed
      }
    }
  });
  const _sfc_main$W = {
    name: "u-loadmore",
    mixins: [mpMixin, mixin, props$9],
    data() {
      return {
        // 粗点
        dotText: "●"
      };
    },
    computed: {
      // 加载的文字显示的样式
      loadTextStyle() {
        return {
          color: this.color,
          fontSize: addUnit(this.fontSize),
          lineHeight: addUnit(this.fontSize),
          backgroundColor: this.bgColor
        };
      },
      // 显示的提示文字
      showText() {
        let text = "";
        if (this.status == "loadmore")
          text = this.loadmoreText;
        else if (this.status == "loading")
          text = this.loadingText;
        else if (this.status == "nomore" && this.isDot)
          text = this.dotText;
        else
          text = this.nomoreText;
        return text;
      }
    },
    emits: ["loadmore"],
    methods: {
      addStyle,
      addUnit,
      loadMore() {
        if (this.status == "loadmore")
          this.$emit("loadmore");
      }
    }
  };
  function _sfc_render$V(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_line = resolveEasycom(vue.resolveDynamicComponent("u-line"), __easycom_0$7);
    const _component_u_loading_icon = resolveEasycom(vue.resolveDynamicComponent("u-loading-icon"), __easycom_1$6);
    return vue.openBlock(), vue.createElementBlock(
      "view",
      {
        class: "u-loadmore",
        style: vue.normalizeStyle([
          $options.addStyle(_ctx.customStyle),
          {
            backgroundColor: _ctx.bgColor,
            marginBottom: $options.addUnit(_ctx.marginBottom),
            marginTop: $options.addUnit(_ctx.marginTop),
            height: $options.addUnit(_ctx.height)
          }
        ])
      },
      [
        _ctx.line ? (vue.openBlock(), vue.createBlock(_component_u_line, {
          key: 0,
          length: "140rpx",
          color: _ctx.lineColor,
          hairline: false,
          dashed: _ctx.dashed
        }, null, 8, ["color", "dashed"])) : vue.createCommentVNode("v-if", true),
        vue.createCommentVNode(" 加载中和没有更多的状态才显示两边的横线 "),
        vue.createElementVNode(
          "view",
          {
            class: vue.normalizeClass([_ctx.status == "loadmore" || _ctx.status == "nomore" ? "u-more" : "", "u-loadmore__content"])
          },
          [
            _ctx.status === "loading" && _ctx.icon ? (vue.openBlock(), vue.createElementBlock("view", {
              key: 0,
              class: "u-loadmore__content__icon-wrap"
            }, [
              vue.createVNode(_component_u_loading_icon, {
                color: _ctx.iconColor,
                size: _ctx.iconSize,
                mode: _ctx.loadingIcon
              }, null, 8, ["color", "size", "mode"])
            ])) : vue.createCommentVNode("v-if", true),
            vue.createCommentVNode(" 如果没有更多的状态下，显示内容为dot（粗点），加载特定样式 "),
            vue.createElementVNode(
              "text",
              {
                class: vue.normalizeClass(["u-line-1", [_ctx.status == "nomore" && _ctx.isDot == true ? "u-loadmore__content__dot-text" : "u-loadmore__content__text"]]),
                style: vue.normalizeStyle([$options.loadTextStyle]),
                onClick: _cache[0] || (_cache[0] = (...args) => $options.loadMore && $options.loadMore(...args))
              },
              vue.toDisplayString($options.showText),
              7
              /* TEXT, CLASS, STYLE */
            )
          ],
          2
          /* CLASS */
        ),
        _ctx.line ? (vue.openBlock(), vue.createBlock(_component_u_line, {
          key: 1,
          length: "140rpx",
          color: _ctx.lineColor,
          hairline: false,
          dashed: _ctx.dashed
        }, null, 8, ["color", "dashed"])) : vue.createCommentVNode("v-if", true)
      ],
      4
      /* STYLE */
    );
  }
  const __easycom_1$4 = /* @__PURE__ */ _export_sfc(_sfc_main$W, [["render", _sfc_render$V], ["__scopeId", "data-v-4ccc1478"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-loadmore/u-loadmore.vue"]]);
  const _sfc_main$V = {
    __name: "Empty",
    props: {
      text: {
        type: String,
        default: "暂无数据"
      },
      mode: {
        type: String,
        default: "data"
      }
    },
    setup(__props, { expose: __expose }) {
      __expose();
      const props2 = __props;
      const __returned__ = { props: props2 };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$U(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_empty = resolveEasycom(vue.resolveDynamicComponent("up-empty"), __easycom_2$4);
    return vue.openBlock(), vue.createElementBlock("view", { class: "flex justify-center items-center" }, [
      vue.createVNode(_component_up_empty, {
        mode: $props.mode,
        text: $props.text
      }, null, 8, ["mode", "text"])
    ]);
  }
  const Empty = /* @__PURE__ */ _export_sfc(_sfc_main$V, [["render", _sfc_render$U], ["__scopeId", "data-v-ffd264d0"], ["__file", "C:/Users/25576/Desktop/code/ds-move/components/Empty.vue"]]);
  const _imports_0 = "/static/image/1.png";
  const _sfc_main$U = {
    __name: "index",
    setup(__props, { expose: __expose }) {
      __expose();
      const userStore = useUserStore();
      const state = vue.reactive({
        list: [],
        pageNum: 1,
        nickName: "",
        loadStatus: "loadmore",
        colorObj: {
          "0": "#ffaa00",
          "2": "#0055ff",
          "1": "#f00"
        },
        bgcolorObj: {
          "0": "rgb(254,238,177)",
          "2": "rgb(217,234,250)",
          "1": "rgb(247,163,163)"
        },
        statusObj: {
          "0": "未开始监管",
          "2": "监管结束",
          "1": "监管中"
        },
        toArchives(id) {
          uni.navigateTo({
            url: "/pages/control/archives?id=" + id
          });
        },
        toTrace(id) {
          uni.navigateTo({
            url: "/pages/user/trace/index?id=" + id
          });
        },
        toCode(id) {
          uni.navigateTo({
            url: "/pages/control/qrcode?id=" + id
          });
        },
        toScan() {
          uni.scanCode({
            success: async function(res) {
              formatAppLog("log", "at pages/control/index.vue:97", "条码类型：", res.result);
              const {
                retCode,
                retMessage
              } = await uni.Request.scanCodeBind({
                accountId: res.result
              });
              if (retCode == "000")
                uni.showToast({
                  icon: "none",
                  title: retMessage
                });
            }
          });
        }
      });
      const getList = async () => {
        state.loadStatus = "loading";
        const {
          retCode,
          result
        } = await uni.Request.listNonCustodialAccountPage({
          pageSize: "6",
          nickName: state.nickName,
          pageNumber: state.pageNum
        });
        if (retCode == "000") {
          formatAppLog("log", "at pages/control/index.vue:124", 11, result);
          state.loadStatus = "loadmore";
          if (result && result.records.length) {
            state.list.push(...result.records);
          } else {
            state.loadStatus = "nomore";
          }
          formatAppLog("log", "at pages/control/index.vue:131", state.list);
        }
      };
      const scrolltolower = () => {
        if (state.loadStatus !== "loadmore")
          return;
        state.pageNum += 1;
        getList();
      };
      const onSearch = () => {
        state.list = [];
        state.pageNum = 1;
        getList();
      };
      onShow(() => {
        onSearch();
      });
      const __returned__ = { userStore, state, getList, scrolltolower, onSearch, ref: vue.ref, reactive: vue.reactive, get Tabbar() {
        return Tabbar;
      }, get useUserStore() {
        return useUserStore;
      }, get onShow() {
        return onShow;
      }, get Empty() {
        return Empty;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$T(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_search = resolveEasycom(vue.resolveDynamicComponent("up-search"), __easycom_0$2);
    const _component_up_icon = resolveEasycom(vue.resolveDynamicComponent("up-icon"), __easycom_1$b);
    const _component_up_loadmore = resolveEasycom(vue.resolveDynamicComponent("up-loadmore"), __easycom_1$4);
    return vue.openBlock(), vue.createElementBlock("view", { class: "" }, [
      vue.createElementVNode("view", { class: "flex items-center" }, [
        vue.createVNode(_component_up_search, {
          placeholder: "取保候审人姓名",
          modelValue: $setup.state.nickName,
          "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.state.nickName = $event),
          showAction: false,
          class: "pt-[10px] px-[10px]",
          onSearch: $setup.onSearch
        }, null, 8, ["modelValue"]),
        vue.createVNode(_component_up_icon, {
          name: "scan",
          size: "30",
          onClick: $setup.state.toScan
        }, null, 8, ["onClick"])
      ]),
      $setup.state.list.length ? (vue.openBlock(), vue.createElementBlock(
        "scroll-view",
        {
          key: 0,
          class: "h-[90vh]",
          "scroll-y": "",
          onScrolltolower: $setup.scrolltolower
        },
        [
          (vue.openBlock(true), vue.createElementBlock(
            vue.Fragment,
            null,
            vue.renderList($setup.state.list, (item) => {
              return vue.openBlock(), vue.createElementBlock("view", {
                class: "relative text-[#666] bg-white rounded-[4px] border border-[#ccc] border-solid m-[10px] p-[10px] flex items-center",
                key: item,
                onClick: ($event) => $setup.state.toArchives(item.accountId)
              }, [
                vue.createElementVNode(
                  "view",
                  {
                    class: "absolute right-0 top-0 px-[10px] py-[4px] rounded-[4px]",
                    style: vue.normalizeStyle({ color: $setup.state.colorObj[item.superviseStatus], background: $setup.state.bgcolorObj[item.superviseStatus] })
                  },
                  vue.toDisplayString($setup.state.statusObj[item.superviseStatus]),
                  5
                  /* TEXT, STYLE */
                ),
                vue.createElementVNode("image", {
                  src: _imports_0,
                  mode: "",
                  class: "w-[72px] h-[72px] rounded-[4px] mr-[10px]"
                }),
                vue.createElementVNode("view", { class: "" }, [
                  vue.createElementVNode("view", null, [
                    vue.createElementVNode(
                      "text",
                      { class: "font-bold text-[16px] text-[#333]" },
                      vue.toDisplayString(item.nickName),
                      1
                      /* TEXT */
                    )
                  ]),
                  vue.createElementVNode(
                    "view",
                    { class: "my-[10px]" },
                    vue.toDisplayString(item.accusationStr),
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode(
                    "view",
                    { class: "my-[5px]" },
                    vue.toDisplayString(item.userPhone),
                    1
                    /* TEXT */
                  )
                ]),
                vue.createElementVNode("view", { class: "flex gap-10 absolute right-[10px] bottom-[10px]" }, [
                  vue.createElementVNode("view", {
                    class: "",
                    onClick: vue.withModifiers(($event) => $setup.state.toTrace(item.accountId), ["stop"])
                  }, [
                    vue.createVNode(_component_up_icon, {
                      name: "../../static/icon/local.png",
                      size: "24"
                    })
                  ], 8, ["onClick"]),
                  vue.createElementVNode("view", {
                    class: "",
                    onClick: vue.withModifiers(($event) => $setup.state.toCode(item.accountId), ["stop"])
                  }, [
                    vue.createVNode(_component_up_icon, {
                      name: "../../static/icon/qrcode.png",
                      size: "24"
                    })
                  ], 8, ["onClick"])
                ])
              ], 8, ["onClick"]);
            }),
            128
            /* KEYED_FRAGMENT */
          )),
          vue.createVNode(_component_up_loadmore, {
            status: $setup.state.loadStatus
          }, null, 8, ["status"])
        ],
        32
        /* NEED_HYDRATION */
      )) : (vue.openBlock(), vue.createBlock($setup["Empty"], {
        key: 1,
        text: "暂无管控列表"
      })),
      vue.createVNode($setup["Tabbar"], {
        type: $setup.userStore.userInfo.type
      }, null, 8, ["type"])
    ]);
  }
  const PagesControlIndex = /* @__PURE__ */ _export_sfc(_sfc_main$U, [["render", _sfc_render$T], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/control/index.vue"]]);
  const _sfc_main$T = {
    __name: "archives",
    setup(__props, { expose: __expose }) {
      __expose();
      const info = vue.ref({});
      const toTrace = () => {
        uni.navigateTo({
          url: "/pages/user/trace/index?id=" + info.value.accountId
        });
      };
      const toCode = () => {
        uni.navigateTo({
          url: "/pages/control/qrcode?id=" + info.value.accountId
        });
      };
      onLoad(async (e) => {
        const {
          retCode,
          result
        } = await uni.Request.getNonCustodialAccountInfo({
          accountId: e.id
        });
        if (retCode == "000") {
          info.value = result;
        }
      });
      const __returned__ = { info, toTrace, toCode, reactive: vue.reactive, ref: vue.ref, get onLoad() {
        return onLoad;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$S(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_avatar = resolveEasycom(vue.resolveDynamicComponent("up-avatar"), __easycom_0$8);
    const _component_up_cell = resolveEasycom(vue.resolveDynamicComponent("up-cell"), __easycom_1$7);
    const _component_up_cell_group = resolveEasycom(vue.resolveDynamicComponent("up-cell-group"), __easycom_2$3);
    const _component_up_icon = resolveEasycom(vue.resolveDynamicComponent("up-icon"), __easycom_1$b);
    return vue.openBlock(), vue.createElementBlock("view", { class: "flex flex-col items-center" }, [
      vue.createElementVNode("view", { class: "absolute h-[200px] w-full bg-[#00aaff] rounded-b-[24px]" }),
      vue.createElementVNode("view", { class: "my-[30px]" }, [
        vue.createVNode(_component_up_avatar, {
          src: "1",
          size: 60,
          shape: "circle"
        })
      ]),
      vue.createVNode(_component_up_cell_group, { border: false }, {
        default: vue.withCtx(() => [
          vue.createElementVNode("view", { class: "text-[18px] font-bold pt-[20px] px-[10px]" }, " 基本信息 "),
          vue.createVNode(_component_up_cell, {
            size: "large",
            title: "姓名",
            value: $setup.info.nickName,
            border: false
          }, null, 8, ["value"]),
          vue.createVNode(_component_up_cell, {
            size: "large",
            title: "性别",
            value: $setup.info.sex && ($setup.info.sex ? "男" : "女") || "--",
            border: false
          }, null, 8, ["value"]),
          vue.createVNode(_component_up_cell, {
            size: "large",
            title: "身份证号",
            value: $setup.info.idNumber,
            border: false
          }, null, 8, ["value"]),
          vue.createVNode(_component_up_cell, {
            size: "large",
            title: "手机号",
            value: $setup.info.userPhone,
            border: false
          }, null, 8, ["value"])
        ]),
        _: 1
        /* STABLE */
      }),
      vue.createVNode(_component_up_cell_group, { border: false }, {
        default: vue.withCtx(() => [
          vue.createElementVNode("view", { class: "text-[18px] font-bold pt-[20px] px-[10px]" }, " 保证人信息 "),
          vue.createVNode(_component_up_cell, {
            size: "large",
            title: "保证人",
            value: $setup.info.guaranteeName || "--",
            border: false
          }, null, 8, ["value"]),
          vue.createVNode(_component_up_cell, {
            size: "large",
            title: "保证人联系方式",
            value: $setup.info.guaranteePhone || "--",
            border: false
          }, null, 8, ["value"])
        ]),
        _: 1
        /* STABLE */
      }),
      vue.createVNode(_component_up_cell_group, { border: false }, {
        default: vue.withCtx(() => [
          vue.createElementVNode("view", { class: "text-[18px] font-bold pt-[20px] px-[10px]" }, " 取保候审信息 "),
          vue.createVNode(_component_up_cell, {
            size: "large",
            title: "决定机关",
            value: $setup.info.unitName,
            border: false
          }, null, 8, ["value"]),
          vue.createVNode(_component_up_cell, {
            size: "large",
            title: "监管人",
            border: false
          }, {
            value: vue.withCtx(() => [
              vue.createTextVNode(
                vue.toDisplayString(`${$setup.info.policeUserName}(民警)、${$setup.info.procuratorUserName}(检察官)`),
                1
                /* TEXT */
              )
            ]),
            _: 1
            /* STABLE */
          }),
          vue.createVNode(_component_up_cell, {
            size: "large",
            title: "取保候审周期",
            value: $setup.info.awaitTrialStartTime + "-" + $setup.info.awaitTrialEndTime,
            border: false
          }, null, 8, ["value"]),
          vue.createVNode(_component_up_cell, {
            size: "large",
            title: "活动/禁止区域",
            border: false
          }, {
            value: vue.withCtx(() => [
              vue.createElementVNode("view", {
                class: "",
                onClick: _cache[0] || (_cache[0] = vue.withModifiers(($event) => $setup.toTrace(), ["stop"]))
              }, [
                vue.createVNode(_component_up_icon, {
                  name: "../../static/icon/local.png",
                  size: "24"
                })
              ])
            ]),
            _: 1
            /* STABLE */
          }),
          vue.createVNode(_component_up_cell, {
            size: "large",
            title: "非羁押码",
            border: false
          }, {
            value: vue.withCtx(() => [
              vue.createElementVNode("view", {
                class: "",
                onClick: _cache[1] || (_cache[1] = vue.withModifiers(($event) => $setup.toCode(), ["stop"]))
              }, [
                vue.createVNode(_component_up_icon, {
                  name: "../../static/icon/qrcode.png",
                  size: "24"
                })
              ])
            ]),
            _: 1
            /* STABLE */
          })
        ]),
        _: 1
        /* STABLE */
      })
    ]);
  }
  const PagesControlArchives = /* @__PURE__ */ _export_sfc(_sfc_main$T, [["render", _sfc_render$S], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/control/archives.vue"]]);
  const _sfc_main$S = {
    __name: "qrcode",
    setup(__props, { expose: __expose }) {
      __expose();
      const state = vue.reactive({
        list: [],
        imgUrl: "",
        score: ""
      });
      onLoad(async (e) => {
        const {
          retCode,
          result
        } = await uni.Request.generateCodeToStream({
          accountId: e.id
        });
        if (retCode == "000") {
          state.imgUrl = result.qrCode;
          state.score = result.score;
        }
        const res = await uni.Request.listUserScore({
          accountId: e.id
        });
        if (res.retCode == "000")
          state.list = res.result;
        formatAppLog("log", "at pages/control/qrcode.vue:57", state.list);
      });
      const __returned__ = { state, reactive: vue.reactive, ref: vue.ref, get onLoad() {
        return onLoad;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$R(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock("view", { class: "p-[16px] text-center bg-white" }, [
      vue.createElementVNode("image", {
        src: $setup.state.imgUrl,
        mode: "",
        class: "w-[200px] h-[200px]"
      }, null, 8, ["src"]),
      vue.createElementVNode(
        "view",
        { class: "text-[24px] font-bold mt-[20px] mb-[30px]" },
        vue.toDisplayString($setup.state.score) + "分 ",
        1
        /* TEXT */
      ),
      (vue.openBlock(true), vue.createElementBlock(
        vue.Fragment,
        null,
        vue.renderList($setup.state.list, (item) => {
          return vue.openBlock(), vue.createElementBlock("view", {
            class: "text-left my-[10px]",
            key: item.date
          }, [
            vue.createElementVNode(
              "view",
              { class: "text-[16px] font-bold" },
              vue.toDisplayString(item.date),
              1
              /* TEXT */
            ),
            (vue.openBlock(true), vue.createElementBlock(
              vue.Fragment,
              null,
              vue.renderList(item.appUserScoreRecordListRespList, (subitem) => {
                return vue.openBlock(), vue.createElementBlock(
                  "view",
                  {
                    class: vue.normalizeClass(["flex my-[10px] p-[8px] rounded-[6px] gap-[10px]", subitem.scoreType ? "bg-[#fff5f4] text-[#f00]" : "bg-[#e1edcf] text-[#9bc2a0]"]),
                    key: subitem
                  },
                  [
                    vue.createElementVNode(
                      "view",
                      { class: "" },
                      vue.toDisplayString(subitem.createTime),
                      1
                      /* TEXT */
                    ),
                    vue.createElementVNode(
                      "view",
                      { class: "flex-1" },
                      vue.toDisplayString(subitem.behavior),
                      1
                      /* TEXT */
                    ),
                    vue.createElementVNode(
                      "view",
                      { class: "" },
                      vue.toDisplayString((subitem.scoreType ? "-" : "+") + subitem.score) + "分 ",
                      1
                      /* TEXT */
                    )
                  ],
                  2
                  /* CLASS */
                );
              }),
              128
              /* KEYED_FRAGMENT */
            ))
          ]);
        }),
        128
        /* KEYED_FRAGMENT */
      ))
    ]);
  }
  const PagesControlQrcode = /* @__PURE__ */ _export_sfc(_sfc_main$S, [["render", _sfc_render$R], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/control/qrcode.vue"]]);
  const _sfc_main$R = {
    __name: "index",
    setup(__props, { expose: __expose }) {
      __expose();
      const userStore = useUserStore();
      const state = vue.reactive({
        messageTypeObj: {
          0: "告警消息",
          1: "提醒通知",
          2: "系统消息"
        },
        iconObj: {
          0: "warning-fill",
          1: "email-fill",
          2: "setting-fill"
        },
        iconClassObj: {
          0: "bg-[#f00]",
          1: "bg-[#ffaa00]",
          2: "bg-[#00aaff]"
        }
      });
      const toDetail = (item) => {
        uni.navigateTo({
          url: "/pages/message/detail?type=" + item.messageType
        });
      };
      onShow(async () => {
        const {
          retCode,
          result
        } = await uni.Request.messageListPage();
        if (retCode == "000")
          state.list = result;
      });
      const __returned__ = { userStore, state, toDetail, reactive: vue.reactive, ref: vue.ref, get Tabbar() {
        return Tabbar;
      }, get useUserStore() {
        return useUserStore;
      }, get onShow() {
        return onShow;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$Q(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    return vue.openBlock(), vue.createElementBlock("view", { class: "" }, [
      (vue.openBlock(true), vue.createElementBlock(
        vue.Fragment,
        null,
        vue.renderList($setup.state.list, (item) => {
          return vue.openBlock(), vue.createElementBlock("view", {
            class: "m-[10px] rounded-[16px] border border-[#ccc] border-solid flex items-center px-[10px] py-[4px] shadow-black shadow",
            key: item.messageType,
            onClick: ($event) => $setup.toDetail(item)
          }, [
            vue.createElementVNode(
              "view",
              {
                class: vue.normalizeClass(["w-[60px] h-[60px] flex justify-center items-center rounded-[8px]", $setup.state.iconClassObj[item.messageType]])
              },
              [
                vue.createVNode(_component_u_icon, {
                  name: $setup.state.iconObj[item.messageType],
                  color: "#fff",
                  size: "36"
                }, null, 8, ["name"])
              ],
              2
              /* CLASS */
            ),
            vue.createElementVNode("view", { class: "w-[78vw] pl-[10px]" }, [
              vue.createElementVNode("view", { class: "flex justify-between items-center mb-[10px]" }, [
                vue.createElementVNode(
                  "view",
                  { class: "text-[18px] font-bold" },
                  vue.toDisplayString($setup.state.messageTypeObj[item.messageType]),
                  1
                  /* TEXT */
                ),
                vue.createElementVNode(
                  "view",
                  { class: "text-[13px] text-[#999]" },
                  vue.toDisplayString($setup.state.createTime),
                  1
                  /* TEXT */
                )
              ]),
              vue.createElementVNode(
                "view",
                { class: "up-line-1" },
                vue.toDisplayString(item.messageContent),
                1
                /* TEXT */
              )
            ])
          ], 8, ["onClick"]);
        }),
        128
        /* KEYED_FRAGMENT */
      )),
      vue.createVNode($setup["Tabbar"], {
        type: $setup.userStore.userInfo.type
      }, null, 8, ["type"])
    ]);
  }
  const PagesMessageIndex = /* @__PURE__ */ _export_sfc(_sfc_main$R, [["render", _sfc_render$Q], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/message/index.vue"]]);
  const _sfc_main$Q = {
    __name: "detail",
    setup(__props, { expose: __expose }) {
      __expose();
      const state = vue.reactive({
        list: [],
        pageNum: 1,
        messageType: "0",
        loadStatus: "loadmore"
      });
      const getList = async () => {
        state.loadStatus = "loading";
        const {
          retCode,
          result
        } = await uni.Request.listMessageByType({
          pageSize: "8",
          messageType: state.messageType,
          pageNumber: state.pageNum
        });
        if (retCode == "000") {
          formatAppLog("log", "at pages/message/detail.vue:41", 11, result);
          state.loadStatus = "loadmore";
          if (result && result.records.length) {
            state.list.push(...result.records);
          } else {
            state.loadStatus = "nomore";
          }
          formatAppLog("log", "at pages/message/detail.vue:48", state.list);
        }
      };
      const scrolltolower = () => {
        if (state.loadStatus !== "loadmore")
          return;
        state.pageNum += 1;
        getList();
      };
      onLoad((e) => {
        state.messageType = e.type;
        getList();
        let title = {
          "0": "告警消息",
          "1": "提醒消息",
          "2": "系统消息"
        };
        uni.setNavigationBarTitle({
          title: title[e.type]
        });
      });
      const __returned__ = { state, getList, scrolltolower, get onLoad() {
        return onLoad;
      }, reactive: vue.reactive, get Empty() {
        return Empty;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$P(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_loadmore = resolveEasycom(vue.resolveDynamicComponent("up-loadmore"), __easycom_1$4);
    return vue.openBlock(), vue.createElementBlock("view", { class: "" }, [
      $setup.state.list.length ? (vue.openBlock(), vue.createElementBlock(
        "scroll-view",
        {
          key: 0,
          class: "h-[90vh]",
          "scroll-y": "",
          onScrolltolower: $setup.scrolltolower
        },
        [
          (vue.openBlock(true), vue.createElementBlock(
            vue.Fragment,
            null,
            vue.renderList($setup.state.list, (item) => {
              return vue.openBlock(), vue.createElementBlock("view", {
                class: "bg-white rounded-[10px] p-[15px] m-[10px]",
                key: item
              }, [
                vue.createElementVNode(
                  "view",
                  { class: "" },
                  vue.toDisplayString(item.messageContent),
                  1
                  /* TEXT */
                ),
                vue.createElementVNode(
                  "view",
                  { class: "mt-[12px] text-[13px]" },
                  vue.toDisplayString(item.createTime),
                  1
                  /* TEXT */
                )
              ]);
            }),
            128
            /* KEYED_FRAGMENT */
          )),
          vue.createVNode(_component_up_loadmore, {
            status: $setup.state.loadStatus
          }, null, 8, ["status"])
        ],
        32
        /* NEED_HYDRATION */
      )) : (vue.openBlock(), vue.createBlock($setup["Empty"], {
        key: 1,
        text: "暂无消息记录"
      }))
    ]);
  }
  const PagesMessageDetail = /* @__PURE__ */ _export_sfc(_sfc_main$Q, [["render", _sfc_render$P], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/message/detail.vue"]]);
  const iconImg = "/static/icon/locate.png";
  const _sfc_main$P = {
    __name: "index",
    setup(__props, { expose: __expose }) {
      __expose();
      const h5FaceVerifyPlugin = requireNativePlugin("DC-WBH5FaceVerifyService");
      const userStore = useUserStore();
      const map = vue.reactive({
        type: void 0,
        latitude: "24.48",
        longitude: "118.18",
        address: "",
        id: "",
        marker: []
      });
      const enterH5FaceVerify = async () => {
        const {
          retCode,
          result
        } = await uni.Request.getFaceCheckLink({
          userPhone: userStore.userInfo.userPhone,
          nickName: userStore.userInfo.nickName,
          idNumber: userStore.userInfo.idNumber
        });
        if (retCode == "000") {
          let orderNo = result.match(/orderNo=([^&]+)&/)[1];
          let url2 = result;
          let thirdurl = "http://se.rohest.cn";
          h5FaceVerifyPlugin.startH5FaceVerify({
            h5faceurl: url2,
            h5thirdurl: thirdurl
          }, (result2) => {
            formatAppLog("log", "at pages/map/index.vue:54", result2, "H5刷脸后跳转到thirdurl所在h5页面的回调");
            uni.Request.queryFacialVerificationResults({
              userPhone: userStore.userInfo.userPhone,
              orderNo,
              whetherSave: 0,
              getFile: "2"
            }).then(async (res) => {
              if (res.retCode == "000") {
                const {
                  retCode: retCode2,
                  retMessage
                } = await uni.Request.checkHandle({
                  spotCheckRecordId: map.id,
                  positionX: map.longitude,
                  positionY: map.latitude,
                  address: "fasfsf"
                });
                if (retCode2 == "000") {
                  uni.showToast({
                    icon: "none",
                    title: retMessage
                  });
                  uni.redirectTo({
                    url: "/pages/check/index"
                  });
                }
              }
            });
            h5FaceVerifyPlugin.destroyH5Activity(null);
          }, (result2) => {
            formatAppLog("log", "at pages/map/index.vue:84", result2, "自定义回调");
          });
        }
      };
      onLoad((e) => {
        map.id = e.id;
        if (e.type)
          map.type = e.type;
        let res;
        if (!e.longitude) {
          userStore.getLocalAddress();
          res = userStore.mapDetail;
        } else {
          res = e;
        }
        formatAppLog("log", "at pages/map/index.vue:100", res);
        map.latitude = res.latitude;
        map.longitude = res.longitude;
        map.marker = [{
          id: 0,
          latitude: res.latitude,
          longitude: res.longitude,
          iconPath: iconImg,
          //显示的图标
          rotate: 0,
          // 旋转度数
          width: 30,
          //宽
          height: 30,
          //高
          //   title:'我在这里',//标注点名
          alpha: 0.5
          //透明度
        }];
      });
      const __returned__ = { h5FaceVerifyPlugin, userStore, map, enterH5FaceVerify, get onLoad() {
        return onLoad;
      }, reactive: vue.reactive, ref: vue.ref, get iconImg() {
        return iconImg;
      }, get useUserStore() {
        return useUserStore;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$O(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock("view", { class: "h-full relative flex flex-col items-center" }, [
      vue.createElementVNode("map", {
        style: { "width": "100%", "height": "100%" },
        scale: 13,
        markers: $setup.map.marker,
        latitude: $setup.map.latitude,
        longitude: $setup.map.longitude
      }, null, 8, ["markers", "latitude", "longitude"]),
      $setup.map.type ? (vue.openBlock(), vue.createElementBlock("cover-view", {
        key: 0,
        class: "absolute bg-[#00aaff] bottom-[100px] w-[200px] py-[10px] rounded-[16px] text-center text-white",
        onClick: $setup.enterH5FaceVerify
      }, " 签到 ")) : vue.createCommentVNode("v-if", true)
    ]);
  }
  const PagesMapIndex = /* @__PURE__ */ _export_sfc(_sfc_main$P, [["render", _sfc_render$O], ["__scopeId", "data-v-a3704cdf"], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/map/index.vue"]]);
  const _sfc_main$O = {
    __name: "signIn",
    setup(__props, { expose: __expose }) {
      __expose();
      const h5FaceVerifyPlugin = requireNativePlugin("DC-WBH5FaceVerifyService");
      const userStore = useUserStore();
      const state = vue.reactive({
        whetherSign: 0,
        signRecordId: "",
        signRecordList: [],
        timer: void 0,
        currentTime: moment(void 0, 3)
      });
      const back = () => {
        uni.navigateBack({
          delta: 1
        });
      };
      const toRecord = () => {
        uni.navigateTo({
          url: "/pages/signIn/index"
        });
      };
      const init = async () => {
        const {
          retCode,
          result
        } = await uni.Request.listUserTodaySign();
        if (retCode == "000") {
          state.signRecordList = result.signRecordList.map((item, index2) => {
            let arr = ["一", "二", "三", "四", "五", "六", "七", "八", "九"];
            return {
              label: `第${arr[index2]}次 ${item.signStartTime}~${item.signEndTime}`
            };
          });
          state.whetherSign = result.whetherSign;
          state.signRecordId = result.signRecordId;
        }
      };
      const enterH5FaceVerify = async () => {
        const {
          retCode,
          result
        } = await uni.Request.getFaceCheckLink({
          userPhone: userStore.userInfo.userPhone,
          nickName: userStore.userInfo.nickName,
          idNumber: userStore.userInfo.idNumber
        });
        if (retCode == "000") {
          let orderNo = result.match(/orderNo=([^&]+)&/)[1];
          let url2 = result;
          let thirdurl = "http://se.rohest.cn";
          formatAppLog("log", "at pages/signIn/signIn.vue:108", thirdurl, url2);
          h5FaceVerifyPlugin.startH5FaceVerify({
            h5faceurl: url2,
            h5thirdurl: thirdurl
          }, (result2) => {
            formatAppLog("log", "at pages/signIn/signIn.vue:113", result2, "H5刷脸后跳转到thirdurl所在h5页面的回调");
            uni.Request.queryFacialVerificationResults({
              userPhone: userStore.userInfo.userPhone,
              orderNo,
              whetherSave: 0,
              getFile: "2"
            }).then(async (res) => {
              if (res.retCode == "000") {
                const {
                  retCode: retCode2,
                  retMessage
                } = await uni.Request.signIn({
                  signRecordId: state.signRecordId
                });
                if (retCode2 == "000") {
                  uni.showToast({
                    icon: "none",
                    title: retMessage
                  });
                }
              }
            });
            h5FaceVerifyPlugin.destroyH5Activity(null);
          }, (result2) => {
            formatAppLog("log", "at pages/signIn/signIn.vue:140", result2, "自定义回调");
          });
        }
      };
      onLoad(() => {
        init();
      });
      onShow(() => {
        state.timer = setInterval(() => {
          state.currentTime = moment(void 0, 3);
        }, 1e3);
      });
      onHide(() => {
        clearInterval(state.timer);
      });
      const __returned__ = { h5FaceVerifyPlugin, userStore, state, back, toRecord, init, enterH5FaceVerify, get Map() {
        return PagesMapIndex;
      }, get moment() {
        return moment;
      }, get onLoad() {
        return onLoad;
      }, get onShow() {
        return onShow;
      }, get onHide() {
        return onHide;
      }, computed: vue.computed, reactive: vue.reactive, ref: vue.ref, get useUserStore() {
        return useUserStore;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$N(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_steps_item = resolveEasycom(vue.resolveDynamicComponent("up-steps-item"), __easycom_3$2);
    const _component_up_steps = resolveEasycom(vue.resolveDynamicComponent("up-steps"), __easycom_4$1);
    const _component_up_empty = resolveEasycom(vue.resolveDynamicComponent("up-empty"), __easycom_2$4);
    const _component_up_button = resolveEasycom(vue.resolveDynamicComponent("up-button"), __easycom_5$1);
    return vue.openBlock(), vue.createElementBlock("view", { class: "" }, [
      vue.createCommentVNode(' <up-navbar title="每日签到" placeholder="">\r\n			<template #left>\r\n				<view class="u-nav-slot flex">\r\n					<up-icon name="arrow-left" size="19" @click="back"></up-icon>\r\n				</view>\r\n			</template>\r\n			<template #right>\r\n				<view class="text-[#55aaff]" @click="toRecord">\r\n					签到记录\r\n				</view>\r\n			</template>\r\n		</up-navbar> '),
      vue.createCommentVNode(' <image src="@/static/image/locate.jpg" mode="aspectFill" class="w-full h-[450px]"></image> '),
      vue.createElementVNode("view", { class: "h-[50vh] overflow-hidden" }, [
        vue.createVNode($setup["Map"])
      ]),
      vue.createElementVNode("view", { class: "text-center flex flex-col items-center mt-[40px] relative pb-[50px]" }, [
        vue.createElementVNode("view", {
          class: "text-[#55aaff] absolute text-[13px] bottom-[60px] right-[10px] w-[36px] h-[36px] rounded-[26px] bg-white p-[8px]",
          onClick: $setup.toRecord
        }, " 签到记录 "),
        $setup.state.signRecordList.length ? (vue.openBlock(), vue.createBlock(_component_up_steps, {
          key: 0,
          current: $setup.state.signRecordList.length,
          activeIcon: "checkmark-circle-fill",
          direction: "column",
          activeColor: "#00aaff"
        }, {
          default: vue.withCtx(() => [
            (vue.openBlock(true), vue.createElementBlock(
              vue.Fragment,
              null,
              vue.renderList($setup.state.signRecordList, (item) => {
                return vue.openBlock(), vue.createBlock(_component_up_steps_item, {
                  title: item.label,
                  key: item,
                  iconSize: "20"
                }, null, 8, ["title"]);
              }),
              128
              /* KEYED_FRAGMENT */
            ))
          ]),
          _: 1
          /* STABLE */
        }, 8, ["current"])) : (vue.openBlock(), vue.createBlock(_component_up_empty, {
          key: 1,
          mode: "data",
          text: "今日还未签到"
        })),
        vue.createElementVNode("view", { class: "w-[250px] fixed bottom-10" }, [
          vue.createVNode(_component_up_button, {
            type: "primary",
            text: $setup.state.currentTime + " 签到",
            shape: "circle",
            disabled: !$setup.state.whetherSign,
            onClick: $setup.enterH5FaceVerify
          }, null, 8, ["text", "disabled"])
        ])
      ]),
      vue.createCommentVNode(' <view class="text-[#999] text-[13px] mt-[10px]">今日你还未签到</view> ')
    ]);
  }
  const PagesSignInSignIn = /* @__PURE__ */ _export_sfc(_sfc_main$O, [["render", _sfc_render$N], ["__scopeId", "data-v-5a07f1f1"], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/signIn/signIn.vue"]]);
  const props$8 = defineMixin({
    props: {
      // 是否显示input
      hasInput: {
        type: Boolean,
        default: () => false
      },
      placeholder: {
        type: String,
        default: () => "请选择"
      },
      format: {
        type: String,
        default: () => ""
      },
      // 是否打开组件
      show: {
        type: Boolean,
        default: () => props$C.datetimePicker.show
      },
      // 弹出的方向，可选值为 top bottom right left center
      popupMode: {
        type: String,
        default: () => props$C.picker.popupMode
      },
      // 是否展示顶部的操作栏
      showToolbar: {
        type: Boolean,
        default: () => props$C.datetimePicker.showToolbar
      },
      // 工具栏右侧内容
      toolbarRightSlot: {
        type: Boolean,
        default: false
      },
      // 绑定值
      modelValue: {
        type: [String, Number],
        default: () => props$C.datetimePicker.value
      },
      // 顶部标题
      title: {
        type: String,
        default: () => props$C.datetimePicker.title
      },
      // 展示格式，mode=date为日期选择，mode=time为时间选择，mode=year-month为年月选择，mode=datetime为日期时间选择
      mode: {
        type: String,
        default: () => props$C.datetimePicker.mode
      },
      // 可选的最大时间
      maxDate: {
        type: Number,
        // 最大默认值为后10年
        default: () => props$C.datetimePicker.maxDate
      },
      // 可选的最小时间
      minDate: {
        type: Number,
        // 最小默认值为前10年
        default: () => props$C.datetimePicker.minDate
      },
      // 可选的最小小时，仅mode=time有效
      minHour: {
        type: Number,
        default: () => props$C.datetimePicker.minHour
      },
      // 可选的最大小时，仅mode=time有效
      maxHour: {
        type: Number,
        default: () => props$C.datetimePicker.maxHour
      },
      // 可选的最小分钟，仅mode=time有效
      minMinute: {
        type: Number,
        default: () => props$C.datetimePicker.minMinute
      },
      // 可选的最大分钟，仅mode=time有效
      maxMinute: {
        type: Number,
        default: () => props$C.datetimePicker.maxMinute
      },
      // 选项过滤函数
      filter: {
        type: [Function, null],
        default: () => props$C.datetimePicker.filter
      },
      // 选项格式化函数
      formatter: {
        type: [Function, null],
        default: () => props$C.datetimePicker.formatter
      },
      // 是否显示加载中状态
      loading: {
        type: Boolean,
        default: () => props$C.datetimePicker.loading
      },
      // 各列中，单个选项的高度
      itemHeight: {
        type: [String, Number],
        default: () => props$C.datetimePicker.itemHeight
      },
      // 取消按钮的文字
      cancelText: {
        type: String,
        default: () => props$C.datetimePicker.cancelText
      },
      // 确认按钮的文字
      confirmText: {
        type: String,
        default: () => props$C.datetimePicker.confirmText
      },
      // 取消按钮的颜色
      cancelColor: {
        type: String,
        default: () => props$C.datetimePicker.cancelColor
      },
      // 确认按钮的颜色
      confirmColor: {
        type: String,
        default: () => props$C.datetimePicker.confirmColor
      },
      // 每列中可见选项的数量
      visibleItemCount: {
        type: [String, Number],
        default: () => props$C.datetimePicker.visibleItemCount
      },
      // 是否允许点击遮罩关闭选择器
      closeOnClickOverlay: {
        type: Boolean,
        default: () => props$C.datetimePicker.closeOnClickOverlay
      },
      // 各列的默认索引
      defaultIndex: {
        type: Array,
        default: () => props$C.datetimePicker.defaultIndex
      }
    }
  });
  var SECONDS_A_MINUTE = 60;
  var SECONDS_A_HOUR = SECONDS_A_MINUTE * 60;
  var SECONDS_A_DAY = SECONDS_A_HOUR * 24;
  var SECONDS_A_WEEK = SECONDS_A_DAY * 7;
  var MILLISECONDS_A_SECOND = 1e3;
  var MILLISECONDS_A_MINUTE = SECONDS_A_MINUTE * MILLISECONDS_A_SECOND;
  var MILLISECONDS_A_HOUR = SECONDS_A_HOUR * MILLISECONDS_A_SECOND;
  var MILLISECONDS_A_DAY = SECONDS_A_DAY * MILLISECONDS_A_SECOND;
  var MILLISECONDS_A_WEEK = SECONDS_A_WEEK * MILLISECONDS_A_SECOND;
  var MS = "millisecond";
  var S = "second";
  var MIN = "minute";
  var H = "hour";
  var D = "day";
  var W = "week";
  var M = "month";
  var Q = "quarter";
  var Y = "year";
  var DATE = "date";
  var FORMAT_DEFAULT = "YYYY-MM-DDTHH:mm:ssZ";
  var INVALID_DATE_STRING = "Invalid Date";
  var REGEX_PARSE = /^(\d{4})[-/]?(\d{1,2})?[-/]?(\d{0,2})[Tt\s]*(\d{1,2})?:?(\d{1,2})?:?(\d{1,2})?[.:]?(\d+)?$/;
  var REGEX_FORMAT = /\[([^\]]+)]|Y{1,4}|M{1,4}|D{1,2}|d{1,4}|H{1,2}|h{1,2}|a|A|m{1,2}|s{1,2}|Z{1,2}|SSS/g;
  const en = {
    name: "en",
    weekdays: "Sunday_Monday_Tuesday_Wednesday_Thursday_Friday_Saturday".split("_"),
    months: "January_February_March_April_May_June_July_August_September_October_November_December".split("_"),
    ordinal: function ordinal(n) {
      var s = ["th", "st", "nd", "rd"];
      var v = n % 100;
      return "[" + n + (s[(v - 20) % 10] || s[v] || s[0]) + "]";
    }
  };
  var padStart = function padStart2(string2, length, pad) {
    var s = String(string2);
    if (!s || s.length >= length)
      return string2;
    return "" + Array(length + 1 - s.length).join(pad) + string2;
  };
  var padZoneStr = function padZoneStr2(instance) {
    var negMinutes = -instance.utcOffset();
    var minutes = Math.abs(negMinutes);
    var hourOffset = Math.floor(minutes / 60);
    var minuteOffset = minutes % 60;
    return (negMinutes <= 0 ? "+" : "-") + padStart(hourOffset, 2, "0") + ":" + padStart(minuteOffset, 2, "0");
  };
  var monthDiff = function monthDiff2(a, b) {
    if (a.date() < b.date())
      return -monthDiff2(b, a);
    var wholeMonthDiff = (b.year() - a.year()) * 12 + (b.month() - a.month());
    var anchor = a.clone().add(wholeMonthDiff, M);
    var c = b - anchor < 0;
    var anchor2 = a.clone().add(wholeMonthDiff + (c ? -1 : 1), M);
    return +(-(wholeMonthDiff + (b - anchor) / (c ? anchor - anchor2 : anchor2 - anchor)) || 0);
  };
  var absFloor = function absFloor2(n) {
    return n < 0 ? Math.ceil(n) || 0 : Math.floor(n);
  };
  var prettyUnit = function prettyUnit2(u) {
    var special = {
      M,
      y: Y,
      w: W,
      d: D,
      D: DATE,
      h: H,
      m: MIN,
      s: S,
      ms: MS,
      Q
    };
    return special[u] || String(u || "").toLowerCase().replace(/s$/, "");
  };
  var isUndefined$1 = function isUndefined2(s) {
    return s === void 0;
  };
  const U = {
    s: padStart,
    z: padZoneStr,
    m: monthDiff,
    a: absFloor,
    p: prettyUnit,
    u: isUndefined$1
  };
  var L = "en";
  var Ls = {};
  Ls[L] = en;
  var IS_DAYJS = "$isDayjsObject";
  var isDayjs = function isDayjs2(d) {
    return d instanceof Dayjs || !!(d && d[IS_DAYJS]);
  };
  var parseLocale = function parseLocale2(preset, object3, isLocal) {
    var l;
    if (!preset)
      return L;
    if (typeof preset === "string") {
      var presetLower = preset.toLowerCase();
      if (Ls[presetLower]) {
        l = presetLower;
      }
      if (object3) {
        Ls[presetLower] = object3;
        l = presetLower;
      }
      var presetSplit = preset.split("-");
      if (!l && presetSplit.length > 1) {
        return parseLocale2(presetSplit[0]);
      }
    } else {
      var name = preset.name;
      Ls[name] = preset;
      l = name;
    }
    if (!isLocal && l)
      L = l;
    return l || !isLocal && L;
  };
  var dayjs = function dayjs2(date3, c) {
    if (isDayjs(date3)) {
      return date3.clone();
    }
    var cfg = typeof c === "object" ? c : {};
    cfg.date = date3;
    cfg.args = arguments;
    return new Dayjs(cfg);
  };
  var wrapper = function wrapper2(date3, instance) {
    return dayjs(date3, {
      locale: instance.$L,
      utc: instance.$u,
      x: instance.$x,
      $offset: instance.$offset
      // todo: refactor; do not use this.$offset in you code
    });
  };
  var Utils = U;
  Utils.l = parseLocale;
  Utils.i = isDayjs;
  Utils.w = wrapper;
  var parseDate = function parseDate2(cfg) {
    var date3 = cfg.date, utc = cfg.utc;
    if (date3 === null)
      return /* @__PURE__ */ new Date(NaN);
    if (Utils.u(date3))
      return /* @__PURE__ */ new Date();
    if (date3 instanceof Date)
      return new Date(date3);
    if (typeof date3 === "string" && !/Z$/i.test(date3)) {
      var d = date3.match(REGEX_PARSE);
      if (d) {
        var m = d[2] - 1 || 0;
        var ms = (d[7] || "0").substring(0, 3);
        if (utc) {
          return new Date(Date.UTC(d[1], m, d[3] || 1, d[4] || 0, d[5] || 0, d[6] || 0, ms));
        }
        return new Date(d[1], m, d[3] || 1, d[4] || 0, d[5] || 0, d[6] || 0, ms);
      }
    }
    return new Date(date3);
  };
  var Dayjs = /* @__PURE__ */ function() {
    function Dayjs2(cfg) {
      this.$L = parseLocale(cfg.locale, null, true);
      this.parse(cfg);
      this.$x = this.$x || cfg.x || {};
      this[IS_DAYJS] = true;
    }
    var _proto = Dayjs2.prototype;
    _proto.parse = function parse(cfg) {
      this.$d = parseDate(cfg);
      this.init();
    };
    _proto.init = function init() {
      var $d = this.$d;
      this.$y = $d.getFullYear();
      this.$M = $d.getMonth();
      this.$D = $d.getDate();
      this.$W = $d.getDay();
      this.$H = $d.getHours();
      this.$m = $d.getMinutes();
      this.$s = $d.getSeconds();
      this.$ms = $d.getMilliseconds();
    };
    _proto.$utils = function $utils() {
      return Utils;
    };
    _proto.isValid = function isValid() {
      return !(this.$d.toString() === INVALID_DATE_STRING);
    };
    _proto.isSame = function isSame(that, units) {
      var other = dayjs(that);
      return this.startOf(units) <= other && other <= this.endOf(units);
    };
    _proto.isAfter = function isAfter(that, units) {
      return dayjs(that) < this.startOf(units);
    };
    _proto.isBefore = function isBefore(that, units) {
      return this.endOf(units) < dayjs(that);
    };
    _proto.$g = function $g(input, get2, set2) {
      if (Utils.u(input))
        return this[get2];
      return this.set(set2, input);
    };
    _proto.unix = function unix() {
      return Math.floor(this.valueOf() / 1e3);
    };
    _proto.valueOf = function valueOf() {
      return this.$d.getTime();
    };
    _proto.startOf = function startOf(units, _startOf) {
      var _this = this;
      var isStartOf = !Utils.u(_startOf) ? _startOf : true;
      var unit = Utils.p(units);
      var instanceFactory = function instanceFactory2(d, m) {
        var ins = Utils.w(_this.$u ? Date.UTC(_this.$y, m, d) : new Date(_this.$y, m, d), _this);
        return isStartOf ? ins : ins.endOf(D);
      };
      var instanceFactorySet = function instanceFactorySet2(method, slice) {
        var argumentStart = [0, 0, 0, 0];
        var argumentEnd = [23, 59, 59, 999];
        return Utils.w(_this.toDate()[method].apply(
          // eslint-disable-line prefer-spread
          _this.toDate("s"),
          (isStartOf ? argumentStart : argumentEnd).slice(slice)
        ), _this);
      };
      var $W = this.$W, $M = this.$M, $D = this.$D;
      var utcPad = "set" + (this.$u ? "UTC" : "");
      switch (unit) {
        case Y:
          return isStartOf ? instanceFactory(1, 0) : instanceFactory(31, 11);
        case M:
          return isStartOf ? instanceFactory(1, $M) : instanceFactory(0, $M + 1);
        case W: {
          var weekStart = this.$locale().weekStart || 0;
          var gap = ($W < weekStart ? $W + 7 : $W) - weekStart;
          return instanceFactory(isStartOf ? $D - gap : $D + (6 - gap), $M);
        }
        case D:
        case DATE:
          return instanceFactorySet(utcPad + "Hours", 0);
        case H:
          return instanceFactorySet(utcPad + "Minutes", 1);
        case MIN:
          return instanceFactorySet(utcPad + "Seconds", 2);
        case S:
          return instanceFactorySet(utcPad + "Milliseconds", 3);
        default:
          return this.clone();
      }
    };
    _proto.endOf = function endOf(arg) {
      return this.startOf(arg, false);
    };
    _proto.$set = function $set(units, _int) {
      var _C$D$C$DATE$C$M$C$Y$C;
      var unit = Utils.p(units);
      var utcPad = "set" + (this.$u ? "UTC" : "");
      var name = (_C$D$C$DATE$C$M$C$Y$C = {}, _C$D$C$DATE$C$M$C$Y$C[D] = utcPad + "Date", _C$D$C$DATE$C$M$C$Y$C[DATE] = utcPad + "Date", _C$D$C$DATE$C$M$C$Y$C[M] = utcPad + "Month", _C$D$C$DATE$C$M$C$Y$C[Y] = utcPad + "FullYear", _C$D$C$DATE$C$M$C$Y$C[H] = utcPad + "Hours", _C$D$C$DATE$C$M$C$Y$C[MIN] = utcPad + "Minutes", _C$D$C$DATE$C$M$C$Y$C[S] = utcPad + "Seconds", _C$D$C$DATE$C$M$C$Y$C[MS] = utcPad + "Milliseconds", _C$D$C$DATE$C$M$C$Y$C)[unit];
      var arg = unit === D ? this.$D + (_int - this.$W) : _int;
      if (unit === M || unit === Y) {
        var date3 = this.clone().set(DATE, 1);
        date3.$d[name](arg);
        date3.init();
        this.$d = date3.set(DATE, Math.min(this.$D, date3.daysInMonth())).$d;
      } else if (name)
        this.$d[name](arg);
      this.init();
      return this;
    };
    _proto.set = function set2(string2, _int2) {
      return this.clone().$set(string2, _int2);
    };
    _proto.get = function get2(unit) {
      return this[Utils.p(unit)]();
    };
    _proto.add = function add(number3, units) {
      var _this2 = this, _C$MIN$C$H$C$S$unit;
      number3 = Number(number3);
      var unit = Utils.p(units);
      var instanceFactorySet = function instanceFactorySet2(n) {
        var d = dayjs(_this2);
        return Utils.w(d.date(d.date() + Math.round(n * number3)), _this2);
      };
      if (unit === M) {
        return this.set(M, this.$M + number3);
      }
      if (unit === Y) {
        return this.set(Y, this.$y + number3);
      }
      if (unit === D) {
        return instanceFactorySet(1);
      }
      if (unit === W) {
        return instanceFactorySet(7);
      }
      var step = (_C$MIN$C$H$C$S$unit = {}, _C$MIN$C$H$C$S$unit[MIN] = MILLISECONDS_A_MINUTE, _C$MIN$C$H$C$S$unit[H] = MILLISECONDS_A_HOUR, _C$MIN$C$H$C$S$unit[S] = MILLISECONDS_A_SECOND, _C$MIN$C$H$C$S$unit)[unit] || 1;
      var nextTimeStamp = this.$d.getTime() + number3 * step;
      return Utils.w(nextTimeStamp, this);
    };
    _proto.subtract = function subtract(number3, string2) {
      return this.add(number3 * -1, string2);
    };
    _proto.format = function format2(formatStr) {
      var _this3 = this;
      var locale = this.$locale();
      if (!this.isValid())
        return locale.invalidDate || INVALID_DATE_STRING;
      var str = formatStr || FORMAT_DEFAULT;
      var zoneStr = Utils.z(this);
      var $H = this.$H, $m = this.$m, $M = this.$M;
      var weekdays = locale.weekdays, months = locale.months, meridiem = locale.meridiem;
      var getShort = function getShort2(arr, index2, full, length) {
        return arr && (arr[index2] || arr(_this3, str)) || full[index2].slice(0, length);
      };
      var get$H = function get$H2(num) {
        return Utils.s($H % 12 || 12, num, "0");
      };
      var meridiemFunc = meridiem || function(hour, minute, isLowercase) {
        var m = hour < 12 ? "AM" : "PM";
        return isLowercase ? m.toLowerCase() : m;
      };
      var matches = function matches2(match) {
        switch (match) {
          case "YY":
            return String(_this3.$y).slice(-2);
          case "YYYY":
            return Utils.s(_this3.$y, 4, "0");
          case "M":
            return $M + 1;
          case "MM":
            return Utils.s($M + 1, 2, "0");
          case "MMM":
            return getShort(locale.monthsShort, $M, months, 3);
          case "MMMM":
            return getShort(months, $M);
          case "D":
            return _this3.$D;
          case "DD":
            return Utils.s(_this3.$D, 2, "0");
          case "d":
            return String(_this3.$W);
          case "dd":
            return getShort(locale.weekdaysMin, _this3.$W, weekdays, 2);
          case "ddd":
            return getShort(locale.weekdaysShort, _this3.$W, weekdays, 3);
          case "dddd":
            return weekdays[_this3.$W];
          case "H":
            return String($H);
          case "HH":
            return Utils.s($H, 2, "0");
          case "h":
            return get$H(1);
          case "hh":
            return get$H(2);
          case "a":
            return meridiemFunc($H, $m, true);
          case "A":
            return meridiemFunc($H, $m, false);
          case "m":
            return String($m);
          case "mm":
            return Utils.s($m, 2, "0");
          case "s":
            return String(_this3.$s);
          case "ss":
            return Utils.s(_this3.$s, 2, "0");
          case "SSS":
            return Utils.s(_this3.$ms, 3, "0");
          case "Z":
            return zoneStr;
        }
        return null;
      };
      return str.replace(REGEX_FORMAT, function(match, $1) {
        return $1 || matches(match) || zoneStr.replace(":", "");
      });
    };
    _proto.utcOffset = function utcOffset() {
      return -Math.round(this.$d.getTimezoneOffset() / 15) * 15;
    };
    _proto.diff = function diff(input, units, _float) {
      var _this4 = this;
      var unit = Utils.p(units);
      var that = dayjs(input);
      var zoneDelta = (that.utcOffset() - this.utcOffset()) * MILLISECONDS_A_MINUTE;
      var diff2 = this - that;
      var getMonth = function getMonth2() {
        return Utils.m(_this4, that);
      };
      var result;
      switch (unit) {
        case Y:
          result = getMonth() / 12;
          break;
        case M:
          result = getMonth();
          break;
        case Q:
          result = getMonth() / 3;
          break;
        case W:
          result = (diff2 - zoneDelta) / MILLISECONDS_A_WEEK;
          break;
        case D:
          result = (diff2 - zoneDelta) / MILLISECONDS_A_DAY;
          break;
        case H:
          result = diff2 / MILLISECONDS_A_HOUR;
          break;
        case MIN:
          result = diff2 / MILLISECONDS_A_MINUTE;
          break;
        case S:
          result = diff2 / MILLISECONDS_A_SECOND;
          break;
        default:
          result = diff2;
          break;
      }
      return _float ? result : Utils.a(result);
    };
    _proto.daysInMonth = function daysInMonth() {
      return this.endOf(M).$D;
    };
    _proto.$locale = function $locale() {
      return Ls[this.$L];
    };
    _proto.locale = function locale(preset, object3) {
      if (!preset)
        return this.$L;
      var that = this.clone();
      var nextLocaleName = parseLocale(preset, object3, true);
      if (nextLocaleName)
        that.$L = nextLocaleName;
      return that;
    };
    _proto.clone = function clone2() {
      return Utils.w(this.$d, this);
    };
    _proto.toDate = function toDate() {
      return new Date(this.valueOf());
    };
    _proto.toJSON = function toJSON() {
      return this.isValid() ? this.toISOString() : null;
    };
    _proto.toISOString = function toISOString() {
      return this.$d.toISOString();
    };
    _proto.toString = function toString2() {
      return this.$d.toUTCString();
    };
    return Dayjs2;
  }();
  var proto = Dayjs.prototype;
  dayjs.prototype = proto;
  [["$ms", MS], ["$s", S], ["$m", MIN], ["$H", H], ["$W", D], ["$M", M], ["$y", Y], ["$D", DATE]].forEach(function(g) {
    proto[g[1]] = function(input) {
      return this.$g(input, g[0], g[1]);
    };
  });
  dayjs.extend = function(plugin, option) {
    if (!plugin.$i) {
      plugin(option, Dayjs, dayjs);
      plugin.$i = true;
    }
    return dayjs;
  };
  dayjs.locale = parseLocale;
  dayjs.isDayjs = isDayjs;
  dayjs.unix = function(timestamp) {
    return dayjs(timestamp * 1e3);
  };
  dayjs.en = Ls[L];
  dayjs.Ls = Ls;
  dayjs.p = {};
  function times(n, iteratee) {
    let index2 = -1;
    const result = Array(n < 0 ? 0 : n);
    while (++index2 < n) {
      result[index2] = iteratee(index2);
    }
    return result;
  }
  const _sfc_main$N = {
    name: "up-datetime-picker",
    mixins: [mpMixin, mixin, props$8],
    data() {
      return {
        // 原来的日期选择器不方便，这里增加一个hasInput选项支持类似element的自带输入框的功能。
        inputValue: "",
        // 表单显示值
        showByClickInput: false,
        // 是否在hasInput模式下显示日期选择弹唱
        columns: [],
        innerDefaultIndex: [],
        innerFormatter: (type2, value2) => value2
      };
    },
    watch: {
      show(newValue, oldValue) {
        if (newValue) {
          this.updateColumnValue(this.innerValue);
        }
      },
      modelValue(newValue) {
        this.init();
      },
      propsChange() {
        this.init();
      }
    },
    computed: {
      // 如果以下这些变量发生了变化，意味着需要重新初始化各列的值
      propsChange() {
        return [this.mode, this.maxDate, this.minDate, this.minHour, this.maxHour, this.minMinute, this.maxMinute, this.filter];
      }
    },
    mounted() {
      this.init();
    },
    emits: ["close", "cancel", "confirm", "change", "update:modelValue"],
    methods: {
      getInputValue(newValue) {
        if (newValue == "" || !newValue || newValue == void 0) {
          this.inputValue = "";
          return;
        }
        if (this.mode == "time") {
          this.inputValue = newValue;
        } else {
          if (this.format) {
            this.inputValue = dayjs(newValue).format(this.format);
          } else {
            let format2 = "";
            switch (this.mode) {
              case "date":
                format2 = "YYYY-MM-DD";
                break;
              case "year-month":
                format2 = "YYYY-MM";
                break;
              case "datetime":
                format2 = "YYYY-MM-DD HH:mm";
                break;
              case "time":
                format2 = "HH:mm";
                break;
            }
            this.inputValue = dayjs(newValue).format(format2);
          }
        }
      },
      init() {
        this.innerValue = this.correctValue(this.modelValue);
        this.updateColumnValue(this.innerValue);
        this.getInputValue(this.innerValue);
      },
      // 在微信小程序中，不支持将函数当做props参数，故只能通过ref形式调用
      setFormatter(e) {
        this.innerFormatter = e;
      },
      // 关闭选择器
      close() {
        if (this.closeOnClickOverlay) {
          this.$emit("close");
        }
      },
      // 点击工具栏的取消按钮
      cancel() {
        if (this.hasInput) {
          this.showByClickInput = false;
        }
        this.$emit("cancel");
      },
      // 点击工具栏的确定按钮
      confirm() {
        this.$emit("update:modelValue", this.innerValue);
        if (this.hasInput) {
          this.getInputValue(this.innerValue);
          this.showByClickInput = false;
        }
        this.$emit("confirm", {
          value: this.innerValue,
          mode: this.mode
        });
      },
      //用正则截取输出值,当出现多组数字时,抛出错误
      intercept(e, type2) {
        let judge = e.match(/\d+/g);
        if (judge.length > 1) {
          error("请勿在过滤或格式化函数时添加数字");
          return 0;
        } else if (type2 && judge[0].length == 4) {
          return judge[0];
        } else if (judge[0].length > 2) {
          error("请勿在过滤或格式化函数时添加数字");
          return 0;
        } else {
          return judge[0];
        }
      },
      // 列发生变化时触发
      change(e) {
        const { indexs, values } = e;
        let selectValue = "";
        if (this.mode === "time") {
          selectValue = `${this.intercept(values[0][indexs[0]])}:${this.intercept(values[1][indexs[1]])}`;
        } else {
          const year = parseInt(this.intercept(values[0][indexs[0]], "year"));
          const month = parseInt(this.intercept(values[1][indexs[1]]));
          let date3 = parseInt(values[2] ? this.intercept(values[2][indexs[2]]) : 1);
          let hour = 0, minute = 0;
          const maxDate = dayjs(`${year}-${month}`).daysInMonth();
          if (this.mode === "year-month") {
            date3 = 1;
          }
          date3 = Math.min(maxDate, date3);
          if (this.mode === "datetime") {
            hour = parseInt(this.intercept(values[3][indexs[3]]));
            minute = parseInt(this.intercept(values[4][indexs[4]]));
          }
          selectValue = Number(new Date(year, month - 1, date3, hour, minute));
        }
        selectValue = this.correctValue(selectValue);
        this.innerValue = selectValue;
        this.updateColumnValue(selectValue);
        this.$emit("change", {
          value: selectValue,
          // 微信小程序不能传递this实例，会因为循环引用而报错
          // picker: this.$refs.picker,
          mode: this.mode
        });
      },
      // 更新各列的值，进行补0、格式化等操作
      updateColumnValue(value2) {
        this.innerValue = value2;
        this.updateColumns();
        setTimeout(() => {
          this.updateIndexs(value2);
        }, 0);
      },
      // 更新索引
      updateIndexs(value2) {
        let values = [];
        const formatter = this.formatter || this.innerFormatter;
        if (this.mode === "time") {
          const timeArr = value2.split(":");
          values = [formatter("hour", timeArr[0]), formatter("minute", timeArr[1])];
        } else {
          values = [
            formatter("year", `${dayjs(value2).year()}`),
            // 月份补0
            formatter("month", padZero(dayjs(value2).month() + 1))
          ];
          if (this.mode === "date") {
            values.push(formatter("day", padZero(dayjs(value2).date())));
          }
          if (this.mode === "datetime") {
            values.push(formatter("day", padZero(dayjs(value2).date())), formatter("hour", padZero(dayjs(value2).hour())), formatter("minute", padZero(dayjs(value2).minute())));
          }
        }
        const indexs = this.columns.map((column, index2) => {
          return Math.max(0, column.findIndex((item) => item === values[index2]));
        });
        this.innerDefaultIndex = indexs;
      },
      // 更新各列的值
      updateColumns() {
        const formatter = this.formatter || this.innerFormatter;
        const results = this.getOriginColumns().map((column) => column.values.map((value2) => formatter(column.type, value2)));
        this.columns = results;
      },
      getOriginColumns() {
        const results = this.getRanges().map(({ type: type2, range: range2 }) => {
          let values = times(range2[1] - range2[0] + 1, (index2) => {
            let value2 = range2[0] + index2;
            value2 = type2 === "year" ? `${value2}` : padZero(value2);
            return value2;
          });
          if (this.filter) {
            values = this.filter(type2, values);
            if (!values || values && values.length == 0) {
              formatAppLog("log", "at uni_modules/uview-plus/components/u-datetime-picker/u-datetime-picker.vue:347", "日期filter结果不能为空");
            }
          }
          return { type: type2, values };
        });
        return results;
      },
      // 通过最大值和最小值生成数组
      generateArray(start, end) {
        return Array.from(new Array(end + 1).keys()).slice(start);
      },
      // 得出合法的时间
      correctValue(value2) {
        const isDateMode = this.mode !== "time";
        if (isDateMode && !dayjs.unix(value2).isValid()) {
          value2 = this.minDate;
        } else if (!isDateMode && !value2) {
          value2 = `${padZero(this.minHour)}:${padZero(this.minMinute)}`;
        }
        if (!isDateMode) {
          if (String(value2).indexOf(":") === -1)
            return error("时间错误，请传递如12:24的格式");
          let [hour, minute] = value2.split(":");
          hour = padZero(range$1(this.minHour, this.maxHour, Number(hour)));
          minute = padZero(range$1(this.minMinute, this.maxMinute, Number(minute)));
          return `${hour}:${minute}`;
        } else {
          value2 = dayjs(value2).isBefore(dayjs(this.minDate)) ? this.minDate : value2;
          value2 = dayjs(value2).isAfter(dayjs(this.maxDate)) ? this.maxDate : value2;
          return value2;
        }
      },
      // 获取每列的最大和最小值
      getRanges() {
        if (this.mode === "time") {
          return [
            {
              type: "hour",
              range: [this.minHour, this.maxHour]
            },
            {
              type: "minute",
              range: [this.minMinute, this.maxMinute]
            }
          ];
        }
        const { maxYear, maxDate, maxMonth, maxHour, maxMinute } = this.getBoundary("max", this.innerValue);
        const { minYear, minDate, minMonth, minHour, minMinute } = this.getBoundary("min", this.innerValue);
        const result = [
          {
            type: "year",
            range: [minYear, maxYear]
          },
          {
            type: "month",
            range: [minMonth, maxMonth]
          },
          {
            type: "day",
            range: [minDate, maxDate]
          },
          {
            type: "hour",
            range: [minHour, maxHour]
          },
          {
            type: "minute",
            range: [minMinute, maxMinute]
          }
        ];
        if (this.mode === "date")
          result.splice(3, 2);
        if (this.mode === "year-month")
          result.splice(2, 3);
        return result;
      },
      // 根据minDate、maxDate、minHour、maxHour等边界值，判断各列的开始和结束边界值
      getBoundary(type2, innerValue) {
        const value2 = new Date(innerValue);
        const boundary = new Date(this[`${type2}Date`]);
        const year = dayjs(boundary).year();
        let month = 1;
        let date3 = 1;
        let hour = 0;
        let minute = 0;
        if (type2 === "max") {
          month = 12;
          date3 = dayjs(value2).daysInMonth();
          hour = 23;
          minute = 59;
        }
        if (dayjs(value2).year() === year) {
          month = dayjs(boundary).month() + 1;
          if (dayjs(value2).month() + 1 === month) {
            date3 = dayjs(boundary).date();
            if (dayjs(value2).date() === date3) {
              hour = dayjs(boundary).hour();
              if (dayjs(value2).hour() === hour) {
                minute = dayjs(boundary).minute();
              }
            }
          }
        }
        return {
          [`${type2}Year`]: year,
          [`${type2}Month`]: month,
          [`${type2}Date`]: date3,
          [`${type2}Hour`]: hour,
          [`${type2}Minute`]: minute
        };
      }
    }
  };
  function _sfc_render$M(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_input = resolveEasycom(vue.resolveDynamicComponent("up-input"), __easycom_0$4);
    const _component_u_picker = resolveEasycom(vue.resolveDynamicComponent("u-picker"), __easycom_5);
    return vue.openBlock(), vue.createElementBlock("view", { class: "u-datetime-picker" }, [
      _ctx.hasInput ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 0,
        class: "u-datetime-picker__has-input",
        onClick: _cache[1] || (_cache[1] = ($event) => $data.showByClickInput = !$data.showByClickInput)
      }, [
        vue.renderSlot(_ctx.$slots, "trigger", { value: $data.inputValue }, () => [
          vue.createVNode(_component_up_input, {
            placeholder: _ctx.placeholder,
            readonly: !!$data.showByClickInput,
            border: "surround",
            modelValue: $data.inputValue,
            "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $data.inputValue = $event)
          }, null, 8, ["placeholder", "readonly", "modelValue"]),
          vue.createElementVNode("div", { class: "input-cover" })
        ], true)
      ])) : vue.createCommentVNode("v-if", true),
      vue.createVNode(_component_u_picker, {
        ref: "picker",
        show: _ctx.show || _ctx.hasInput && $data.showByClickInput,
        popupMode: _ctx.popupMode,
        closeOnClickOverlay: _ctx.closeOnClickOverlay,
        columns: $data.columns,
        title: _ctx.title,
        itemHeight: _ctx.itemHeight,
        showToolbar: _ctx.showToolbar,
        visibleItemCount: _ctx.visibleItemCount,
        defaultIndex: $data.innerDefaultIndex,
        cancelText: _ctx.cancelText,
        confirmText: _ctx.confirmText,
        cancelColor: _ctx.cancelColor,
        confirmColor: _ctx.confirmColor,
        toolbarRightSlot: _ctx.toolbarRightSlot,
        onClose: $options.close,
        onCancel: $options.cancel,
        onConfirm: $options.confirm,
        onChange: $options.change
      }, {
        "toolbar-right": vue.withCtx(() => [
          vue.renderSlot(_ctx.$slots, "toolbar-right", {}, void 0, true)
        ]),
        "toolbar-bottom": vue.withCtx(() => [
          vue.renderSlot(_ctx.$slots, "toolbar-bottom", {}, void 0, true)
        ]),
        _: 3
        /* FORWARDED */
      }, 8, ["show", "popupMode", "closeOnClickOverlay", "columns", "title", "itemHeight", "showToolbar", "visibleItemCount", "defaultIndex", "cancelText", "confirmText", "cancelColor", "confirmColor", "toolbarRightSlot", "onClose", "onCancel", "onConfirm", "onChange"])
    ]);
  }
  const __easycom_3$1 = /* @__PURE__ */ _export_sfc(_sfc_main$N, [["render", _sfc_render$M], ["__scopeId", "data-v-e7a0f1eb"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-datetime-picker/u-datetime-picker.vue"]]);
  const props$7 = defineMixin({
    props: {
      // 吸顶容器到顶部某个距离的时候，进行吸顶，在H5平台，NavigationBar为44px
      offsetTop: {
        type: [String, Number],
        default: () => props$C.sticky.offsetTop
      },
      // 自定义导航栏的高度
      customNavHeight: {
        type: [String, Number],
        default: () => props$C.sticky.customNavHeight
      },
      // 是否开启吸顶功能
      disabled: {
        type: Boolean,
        default: () => props$C.sticky.disabled
      },
      // 吸顶区域的背景颜色
      bgColor: {
        type: String,
        default: () => props$C.sticky.bgColor
      },
      // z-index值
      zIndex: {
        type: [String, Number],
        default: () => props$C.sticky.zIndex
      },
      // 列表中的索引值
      index: {
        type: [String, Number],
        default: () => props$C.sticky.index
      }
    }
  });
  const zIndex = {
    toast: 10090,
    noNetwork: 10080,
    // popup包含popup，actionsheet，keyboard，picker的值
    popup: 10075,
    mask: 10070,
    navbar: 980,
    topTips: 975,
    sticky: 970,
    indexListSticky: 965
  };
  const _sfc_main$M = {
    name: "u-sticky",
    mixins: [mpMixin, mixin, props$7],
    data() {
      return {
        cssSticky: false,
        // 是否使用css的sticky实现
        stickyTop: 0,
        // 吸顶的top值，因为可能受自定义导航栏影响，最终的吸顶值非offsetTop值
        elId: guid(),
        left: 0,
        // js模式时，吸顶的内容因为处于postition: fixed模式，为了和原来保持一致的样式，需要记录并重新设置它的left，height，width属性
        width: "auto",
        height: "auto",
        fixed: false
        // js模式时，是否处于吸顶模式
      };
    },
    computed: {
      style() {
        const style = {};
        if (!this.disabled) {
          if (this.cssSticky) {
            style.position = "sticky";
            style.zIndex = this.uZindex;
            style.top = addUnit(this.stickyTop);
          } else {
            style.height = this.fixed ? this.height + "px" : "auto";
          }
        } else {
          style.position = "static";
        }
        style.backgroundColor = this.bgColor;
        return deepMerge$2(addStyle(this.customStyle), style);
      },
      // 吸顶内容的样式
      stickyContent() {
        const style = {};
        if (!this.cssSticky) {
          style.position = this.fixed ? "fixed" : "static";
          style.top = this.stickyTop + "px";
          style.left = this.left + "px";
          style.width = this.width == "auto" ? "auto" : this.width + "px";
          style.zIndex = this.uZindex;
        }
        return style;
      },
      uZindex() {
        return this.zIndex ? this.zIndex : zIndex.sticky;
      }
    },
    mounted() {
      this.init();
    },
    methods: {
      init() {
        this.getStickyTop();
        this.checkSupportCssSticky();
        if (!this.cssSticky) {
          !this.disabled && this.initObserveContent();
        }
      },
      initObserveContent() {
        this.$uGetRect("#" + this.elId).then((res) => {
          this.height = res.height;
          this.left = res.left;
          this.width = res.width;
          this.$nextTick(() => {
            this.observeContent();
          });
        });
      },
      observeContent() {
        this.disconnectObserver("contentObserver");
        const contentObserver = uni.createIntersectionObserver({
          // 检测的区间范围
          thresholds: [0.95, 0.98, 1]
        });
        contentObserver.relativeToViewport({
          top: -this.stickyTop
        });
        contentObserver.observe(`#${this.elId}`, (res) => {
          this.setFixed(res.boundingClientRect.top);
        });
        this.contentObserver = contentObserver;
      },
      setFixed(top) {
        const fixed = top <= this.stickyTop;
        this.fixed = fixed;
      },
      disconnectObserver(observerName) {
        const observer = this[observerName];
        observer && observer.disconnect();
      },
      getStickyTop() {
        this.stickyTop = getPx(this.offsetTop) + getPx(this.customNavHeight);
      },
      async checkSupportCssSticky() {
        if (os() === "android" && Number(sys().system) > 8) {
          this.cssSticky = true;
        }
        this.cssSticky = await this.checkComputedStyle();
        if (os() === "ios") {
          this.cssSticky = true;
        }
      },
      // 在APP和微信小程序上，通过uni.createSelectorQuery可以判断是否支持css sticky
      checkComputedStyle() {
        return new Promise((resolve) => {
          uni.createSelectorQuery().in(this).select(".u-sticky").fields({
            computedStyle: ["position"]
          }).exec((e) => {
            resolve("sticky" === e[0].position);
          });
        });
      },
      // H5通过创建元素的形式嗅探是否支持css sticky
      // 判断浏览器是否支持sticky属性
      checkCssStickyForH5() {
      }
    },
    beforeUnmount() {
      this.disconnectObserver("contentObserver");
    }
  };
  function _sfc_render$L(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock("view", {
      class: "u-sticky",
      id: $data.elId,
      style: vue.normalizeStyle([$options.style])
    }, [
      vue.createElementVNode(
        "view",
        {
          style: vue.normalizeStyle([$options.stickyContent]),
          class: "u-sticky__content"
        },
        [
          vue.renderSlot(_ctx.$slots, "default", {}, void 0, true)
        ],
        4
        /* STYLE */
      )
    ], 12, ["id"]);
  }
  const __easycom_1$3 = /* @__PURE__ */ _export_sfc(_sfc_main$M, [["render", _sfc_render$L], ["__scopeId", "data-v-8b303089"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-sticky/u-sticky.vue"]]);
  const props$6 = defineMixin({
    props: {
      // 标题
      title: {
        type: String,
        default: () => props$C.collapseItem.title
      },
      // 标题右侧内容
      value: {
        type: String,
        default: () => props$C.collapseItem.value
      },
      // 标题下方的描述信息
      label: {
        type: String,
        default: () => props$C.collapseItem.label
      },
      // 是否禁用折叠面板
      disabled: {
        type: Boolean,
        default: () => props$C.collapseItem.disabled
      },
      // 是否展示右侧箭头并开启点击反馈
      isLink: {
        type: Boolean,
        default: () => props$C.collapseItem.isLink
      },
      // 是否开启点击反馈
      clickable: {
        type: Boolean,
        default: () => props$C.collapseItem.clickable
      },
      // 是否显示内边框
      border: {
        type: Boolean,
        default: () => props$C.collapseItem.border
      },
      // 标题的对齐方式
      align: {
        type: String,
        default: () => props$C.collapseItem.align
      },
      // 唯一标识符
      name: {
        type: [String, Number],
        default: () => props$C.collapseItem.name
      },
      // 标题左侧图片，可为绝对路径的图片或内置图标
      icon: {
        type: String,
        default: () => props$C.collapseItem.icon
      },
      // 面板展开收起的过渡时间，单位ms
      duration: {
        type: Number,
        default: () => props$C.collapseItem.duration
      },
      // 显示右侧图标
      showRight: {
        type: Boolean,
        default: () => props$C.collapseItem.showRight
      }
    }
  });
  const _sfc_main$L = {
    name: "u-collapse-item",
    mixins: [mpMixin, mixin, props$6],
    data() {
      return {
        elId: guid(),
        // uni.createAnimation的导出数据
        animationData: {},
        // 是否展开状态
        expanded: false,
        // 根据expanded确定是否显示border，为了控制展开时，cell的下划线更好的显示效果，进行一定时间的延时
        showBorder: false,
        // 是否动画中，如果是则不允许继续触发点击
        animating: false,
        // 父组件u-collapse的参数
        parentData: {
          accordion: false,
          border: false
        }
      };
    },
    watch: {
      expanded(n) {
        clearTimeout(this.timer);
        this.timer = null;
        this.timer = setTimeout(() => {
          this.showBorder = n;
        }, n ? 10 : 290);
      }
    },
    mounted() {
      this.init();
    },
    methods: {
      // 异步获取内容，或者动态修改了内容时，需要重新初始化
      async init() {
        this.updateParentData();
        if (!this.parent) {
          return error("u-collapse-item必须要搭配u-collapse组件使用");
        }
        const {
          value: value2,
          accordion,
          children = []
        } = this.parent;
        if (accordion) {
          if (test.array(value2)) {
            return error("手风琴模式下，u-collapse组件的value参数不能为数组");
          }
          this.expanded = this.name == value2;
        } else {
          if (!test.array(value2) && value2 !== null) {
            return error("非手风琴模式下，u-collapse组件的value参数必须为数组");
          }
          this.expanded = (value2 || []).some((item) => item == this.name);
        }
        await vue.nextTick();
        this.setContentAnimate();
      },
      updateParentData() {
        this.getParentData("u-collapse");
      },
      async setContentAnimate() {
        const rect = await this.queryRect();
        const height = this.expanded ? rect.height : 0;
        this.animating = true;
        const animation = uni.createAnimation({
          timingFunction: "ease-in-out"
        });
        animation.height(height).step({
          duration: this.duration
        }).step();
        this.animationData = animation.export();
        sleep(this.duration).then(() => {
          this.animating = false;
        });
      },
      // 点击collapsehead头部
      clickHandler() {
        if (this.disabled && this.animating)
          return;
        this.parent && this.parent.onChange(this);
      },
      // 查询内容高度
      queryRect() {
        return new Promise((resolve) => {
          this.$uGetRect(`#${this.elId}`).then((size) => {
            resolve(size);
          });
        });
      }
    }
  };
  function _sfc_render$K(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    const _component_u_cell = resolveEasycom(vue.resolveDynamicComponent("u-cell"), __easycom_1$7);
    const _component_u_line = resolveEasycom(vue.resolveDynamicComponent("u-line"), __easycom_0$7);
    return vue.openBlock(), vue.createElementBlock("view", { class: "u-collapse-item" }, [
      vue.createVNode(_component_u_cell, {
        title: _ctx.$slots.title ? "" : _ctx.title,
        value: _ctx.value,
        label: _ctx.label,
        icon: _ctx.icon,
        isLink: _ctx.isLink,
        clickable: _ctx.clickable,
        border: $data.parentData.border && $data.showBorder,
        onClick: $options.clickHandler,
        arrowDirection: $data.expanded ? "up" : "down",
        disabled: _ctx.disabled
      }, {
        title: vue.withCtx(() => [
          vue.renderSlot(_ctx.$slots, "title", {}, () => [
            !_ctx.$slots.title && _ctx.title ? (vue.openBlock(), vue.createElementBlock(
              "text",
              { key: 0 },
              vue.toDisplayString(_ctx.title),
              1
              /* TEXT */
            )) : vue.createCommentVNode("v-if", true)
          ], true)
        ]),
        icon: vue.withCtx(() => [
          vue.renderSlot(_ctx.$slots, "icon", {}, () => [
            !_ctx.$slots.icon && _ctx.icon ? (vue.openBlock(), vue.createBlock(_component_u_icon, {
              key: 0,
              size: 22,
              name: _ctx.icon
            }, null, 8, ["name"])) : vue.createCommentVNode("v-if", true)
          ], true)
        ]),
        value: vue.withCtx(() => [
          vue.renderSlot(_ctx.$slots, "value", {}, () => [
            !_ctx.$slots.value && _ctx.value ? (vue.openBlock(), vue.createElementBlock(
              "text",
              { key: 0 },
              vue.toDisplayString(_ctx.value),
              1
              /* TEXT */
            )) : vue.createCommentVNode("v-if", true)
          ], true)
        ]),
        "right-icon": vue.withCtx(() => [
          _ctx.showRight ? (vue.openBlock(), vue.createElementBlock(
            vue.Fragment,
            { key: 0 },
            [
              !_ctx.$slots["right-icon"] ? (vue.openBlock(), vue.createBlock(_component_u_icon, {
                key: 0,
                size: 16,
                name: "arrow-right"
              })) : vue.createCommentVNode("v-if", true),
              vue.renderSlot(_ctx.$slots, "right-icon", {}, void 0, true)
            ],
            64
            /* STABLE_FRAGMENT */
          )) : vue.createCommentVNode("v-if", true)
        ]),
        _: 3
        /* FORWARDED */
      }, 8, ["title", "value", "label", "icon", "isLink", "clickable", "border", "onClick", "arrowDirection", "disabled"]),
      vue.createElementVNode("view", {
        class: "u-collapse-item__content",
        animation: $data.animationData,
        ref: "animation"
      }, [
        vue.createElementVNode("view", {
          class: "u-collapse-item__content__text content-class",
          id: $data.elId,
          ref: $data.elId
        }, [
          vue.renderSlot(_ctx.$slots, "default", {}, void 0, true)
        ], 8, ["id"])
      ], 8, ["animation"]),
      $data.parentData.border ? (vue.openBlock(), vue.createBlock(_component_u_line, { key: 0 })) : vue.createCommentVNode("v-if", true)
    ]);
  }
  const __easycom_3 = /* @__PURE__ */ _export_sfc(_sfc_main$L, [["render", _sfc_render$K], ["__scopeId", "data-v-82f3baf9"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-collapse-item/u-collapse-item.vue"]]);
  const props$5 = defineMixin({
    props: {
      // 当前展开面板的name，非手风琴模式：[<string | number>]，手风琴模式：string | number
      value: {
        type: [String, Number, Array, null],
        default: () => props$C.collapse.value
      },
      // 是否手风琴模式
      accordion: {
        type: Boolean,
        default: () => props$C.collapse.accordion
      },
      // 是否显示外边框
      border: {
        type: Boolean,
        default: () => props$C.collapse.border
      }
    }
  });
  const _sfc_main$K = {
    name: "u-collapse",
    mixins: [mpMixin, mixin, props$5],
    watch: {
      needInit() {
        this.init();
      },
      // 当父组件需要子组件需要共享的参数发生了变化，手动通知子组件
      parentData() {
        if (this.children.length) {
          this.children.map((child) => {
            typeof child.updateParentData === "function" && child.updateParentData();
          });
        }
      }
    },
    created() {
      this.children = [];
    },
    computed: {
      needInit() {
        return [this.accordion, this.value];
      }
    },
    emits: ["open", "close", "change"],
    methods: {
      // 重新初始化一次内部的所有子元素
      init() {
        this.children.map((child) => {
          child.init();
        });
      },
      /**
       * collapse-item被点击时触发，由collapse统一处理各子组件的状态
       * @param {Object} target 被操作的面板的实例
       */
      onChange(target) {
        let changeArr = [];
        this.children.map((child, index2) => {
          if (this.accordion) {
            child.expanded = child === target ? !target.expanded : false;
            child.setContentAnimate();
          } else {
            if (child === target) {
              child.expanded = !child.expanded;
              child.setContentAnimate();
            }
          }
          changeArr.push({
            // 如果没有定义name属性，则默认返回组件的index索引
            name: child.name || index2,
            status: child.expanded ? "open" : "close"
          });
        });
        this.$emit("change", changeArr);
        this.$emit(target.expanded ? "open" : "close", target.name);
      }
    }
  };
  function _sfc_render$J(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_line = resolveEasycom(vue.resolveDynamicComponent("u-line"), __easycom_0$7);
    return vue.openBlock(), vue.createElementBlock("view", { class: "u-collapse" }, [
      _ctx.border ? (vue.openBlock(), vue.createBlock(_component_u_line, { key: 0 })) : vue.createCommentVNode("v-if", true),
      vue.renderSlot(_ctx.$slots, "default", {}, void 0, true)
    ]);
  }
  const __easycom_4 = /* @__PURE__ */ _export_sfc(_sfc_main$K, [["render", _sfc_render$J], ["__scopeId", "data-v-90f85a74"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-collapse/u-collapse.vue"]]);
  const _sfc_main$J = {
    __name: "index",
    setup(__props, { expose: __expose }) {
      __expose();
      const userStore = useUserStore();
      const searchFrom = vue.reactive({
        signStartTime1: null,
        signEndTime1: null,
        signStartTime: void 0,
        signEndTime: void 0
      });
      const dateRef = vue.ref("");
      const dateRef1 = vue.ref("");
      const state = vue.reactive({
        selectTab: "0",
        pageNum: 1,
        list: [],
        loadStatus: "loadmore",
        exceptionTypeObj: {
          "0": "定位异常"
        },
        appealStatusObj: {
          "0": "待处理",
          "1": "已同意",
          "2": "已拒绝"
        },
        list: [],
        colorObj: {
          "0": "#f00",
          "2": "#ffaa00",
          "1": "#0055ff"
        },
        bgcolorObj: {
          "0": "rgb(255,245,244)",
          "2": "rgb(248,225,198)",
          "1": "rgb(225,230,254)"
        },
        statusObj: {
          "0": "未签到",
          "2": "位置异常",
          "1": "已签到"
        },
        fullName(item, index2) {
          let arr = ["一", "二", "三", "四", "五", "六", "七", "八", "九"];
          return `第${arr[index2]}次 ${item.signStartTime}~${item.signEndTime}`;
        },
        setDefault(value2, type2) {
          if (value2)
            return;
          if (type2) {
            dateRef1.value.updateColumnValue(moment(void 0, 2));
            dateRef1.value.innerValue = getTimestamp();
          } else {
            dateRef.value.updateColumnValue(moment(void 0, 2));
            dateRef.value.innerValue = getTimestamp();
          }
        },
        onSearch() {
          state.pageNum = 1;
          state.list = [];
          if (searchFrom.signStartTime1)
            searchFrom.signStartTime = moment(searchFrom.signStartTime1, 2);
          if (searchFrom.signEndTime1)
            searchFrom.signEndTime = moment(searchFrom.signEndTime1, 2);
          getList();
        }
      });
      const change = (e) => {
        state.selectTab = e;
        state.onSearch();
      };
      const getList = async () => {
        var _a;
        state.loadStatus = "loading";
        let api = {
          "0": uni.Request.listSignPage,
          "1": uni.Request.listSignAppealPage
        };
        const {
          retCode,
          result
        } = await api[state.selectTab]({
          // ...searchFrom,
          signEndTime: searchFrom.signEndTime || void 0,
          signStartTime: searchFrom.signStartTime || void 0,
          pageSize: "6",
          pageNumber: state.pageNum
        });
        if (retCode == "000") {
          state.loadStatus = "loadmore";
          if (result && ((_a = result.records) == null ? void 0 : _a.length)) {
            state.list.push(...result.records);
          } else {
            state.loadStatus = "nomore";
          }
        }
      };
      const scrolltolower = () => {
        if (state.loadStatus !== "loadmore")
          return;
        state.pageNum += 1;
        getList();
      };
      const toDetail = (item) => {
        uni.navigateTo({
          url: "/pages/signIn/detail?id=" + item.signAppealId
        });
      };
      const toApply = (item) => {
        if (item.signStatus == "2")
          uni.navigateTo({
            url: "/pages/signIn/apply?id=" + item.signRecordId
          });
      };
      onShow(() => {
        state.onSearch();
      });
      const __returned__ = { userStore, searchFrom, dateRef, dateRef1, state, change, getList, scrolltolower, toDetail, toApply, reactive: vue.reactive, ref: vue.ref, get onShow() {
        return onShow;
      }, get useUserStore() {
        return useUserStore;
      }, get moment() {
        return moment;
      }, get getTimestamp() {
        return getTimestamp;
      }, get Empty() {
        return Empty;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$I(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_datetime_picker = resolveEasycom(vue.resolveDynamicComponent("up-datetime-picker"), __easycom_3$1);
    const _component_up_sticky = resolveEasycom(vue.resolveDynamicComponent("up-sticky"), __easycom_1$3);
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    const _component_up_steps_item = resolveEasycom(vue.resolveDynamicComponent("up-steps-item"), __easycom_3$2);
    const _component_up_steps = resolveEasycom(vue.resolveDynamicComponent("up-steps"), __easycom_4$1);
    const _component_up_collapse_item = resolveEasycom(vue.resolveDynamicComponent("up-collapse-item"), __easycom_3);
    const _component_up_collapse = resolveEasycom(vue.resolveDynamicComponent("up-collapse"), __easycom_4);
    const _component_up_loadmore = resolveEasycom(vue.resolveDynamicComponent("up-loadmore"), __easycom_1$4);
    const _component_up_tabbar_item = resolveEasycom(vue.resolveDynamicComponent("up-tabbar-item"), __easycom_8);
    const _component_up_tabbar = resolveEasycom(vue.resolveDynamicComponent("up-tabbar"), __easycom_9);
    return vue.openBlock(), vue.createElementBlock("view", { class: "" }, [
      $setup.state.selectTab == "0" ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 0 },
        [
          vue.createVNode(_component_up_sticky, null, {
            default: vue.withCtx(() => [
              vue.createElementVNode("view", { class: "flex gap-10 py-[4px] px-[10px] bg-white" }, [
                vue.createVNode(_component_up_datetime_picker, {
                  hasInput: "",
                  modelValue: $setup.searchFrom.signStartTime1,
                  "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.searchFrom.signStartTime1 = $event),
                  title: "开始时间",
                  mode: "date",
                  ref: "dateRef",
                  placeholder: "开始时间",
                  onConfirm: $setup.state.onSearch,
                  onClick: _cache[1] || (_cache[1] = ($event) => $setup.state.setDefault($setup.searchFrom.signStartTime1))
                }, null, 8, ["modelValue", "onConfirm"]),
                vue.createVNode(_component_up_datetime_picker, {
                  hasInput: "",
                  modelValue: $setup.searchFrom.signEndTime1,
                  "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => $setup.searchFrom.signEndTime1 = $event),
                  title: "结束时间",
                  mode: "date",
                  ref: "dateRef1",
                  placeholder: "结束时间",
                  onConfirm: $setup.state.onSearch,
                  onClick: _cache[3] || (_cache[3] = ($event) => $setup.state.setDefault($setup.searchFrom.signEndTime1, 1))
                }, null, 8, ["modelValue", "onConfirm"])
              ])
            ]),
            _: 1
            /* STABLE */
          }),
          $setup.state.list.length ? (vue.openBlock(), vue.createElementBlock(
            "scroll-view",
            {
              key: 0,
              class: "h-[80vh]",
              "scroll-y": "",
              onScrolltolower: $setup.scrolltolower
            },
            [
              (vue.openBlock(true), vue.createElementBlock(
                vue.Fragment,
                null,
                vue.renderList($setup.state.list, (item) => {
                  return vue.openBlock(), vue.createElementBlock("view", {
                    class: "m-[10px] p-[15px] bg-white rounded-[10px]",
                    key: item
                  }, [
                    $setup.userStore.userInfo.type == "5" ? (vue.openBlock(), vue.createElementBlock(
                      "view",
                      {
                        key: 0,
                        class: "font-bold mb-[10px]"
                      },
                      vue.toDisplayString(item.createTime),
                      1
                      /* TEXT */
                    )) : vue.createCommentVNode("v-if", true),
                    $setup.userStore.userInfo.type == "3" ? (vue.openBlock(), vue.createElementBlock("view", {
                      key: 1,
                      class: "font-bold mb-[10px]"
                    }, " 张三的签到记录 ")) : vue.createCommentVNode("v-if", true),
                    vue.createVNode(_component_up_steps, {
                      current: item.signRecordList.length - 1,
                      activeIcon: "checkmark-circle-fill",
                      direction: "column",
                      activeColor: "#969799"
                    }, {
                      default: vue.withCtx(() => [
                        (vue.openBlock(true), vue.createElementBlock(
                          vue.Fragment,
                          null,
                          vue.renderList(item.signRecordList, (subItem, index2) => {
                            return vue.openBlock(), vue.createBlock(_component_up_steps_item, {
                              title: $setup.state.fullName(subItem, index2),
                              key: subItem,
                              iconSize: "20",
                              onClick: ($event) => $setup.toApply(subItem)
                            }, {
                              desc: vue.withCtx(() => [
                                vue.createElementVNode(
                                  "view",
                                  {
                                    class: "flex items-center bg-opacity-50 rounded-[10px] p-[8px]",
                                    style: vue.normalizeStyle({ color: $setup.state.colorObj[subItem.signStatus], background: $setup.state.bgcolorObj[subItem.signStatus] })
                                  },
                                  [
                                    vue.createElementVNode("view", { class: "" }, [
                                      vue.createVNode(_component_u_icon, {
                                        name: "map-fill",
                                        color: $setup.state.colorObj[subItem.signStatus]
                                      }, null, 8, ["color"])
                                    ]),
                                    vue.createElementVNode("view", { class: "text-[13px]" }, [
                                      subItem.signStatus == 2 ? (vue.openBlock(), vue.createElementBlock(
                                        "view",
                                        { key: 0 },
                                        vue.toDisplayString(subItem.address),
                                        1
                                        /* TEXT */
                                      )) : (vue.openBlock(), vue.createElementBlock(
                                        "view",
                                        { key: 1 },
                                        vue.toDisplayString($setup.state.statusObj[subItem.signStatus]),
                                        1
                                        /* TEXT */
                                      )),
                                      vue.createElementVNode(
                                        "view",
                                        null,
                                        vue.toDisplayString(`${subItem.scoreType ? "-" : "+"}${subItem.score}分`),
                                        1
                                        /* TEXT */
                                      )
                                    ])
                                  ],
                                  4
                                  /* STYLE */
                                )
                              ]),
                              _: 2
                              /* DYNAMIC */
                            }, 1032, ["title", "onClick"]);
                          }),
                          128
                          /* KEYED_FRAGMENT */
                        ))
                      ]),
                      _: 2
                      /* DYNAMIC */
                    }, 1032, ["current"]),
                    $setup.userStore.userInfo.type == "3" ? (vue.openBlock(), vue.createBlock(
                      _component_up_collapse,
                      {
                        key: 2,
                        border: false
                      },
                      {
                        default: vue.withCtx(() => [
                          vue.createVNode(
                            _component_up_collapse_item,
                            {
                              title: "其他时间签到记录",
                              icon: "clock",
                              border: false
                            },
                            {
                              default: vue.withCtx(() => [
                                (vue.openBlock(), vue.createElementBlock(
                                  vue.Fragment,
                                  null,
                                  vue.renderList(3, (item2) => {
                                    return vue.createElementVNode("view", {
                                      class: "flex gap-10 my-[5px]",
                                      key: item2
                                    }, [
                                      vue.createVNode(_component_u_icon, { name: "map-fill" }),
                                      vue.createElementVNode("text", null, "17:00"),
                                      vue.createElementVNode("text", null, "陕西省西安市长安区")
                                    ]);
                                  }),
                                  64
                                  /* STABLE_FRAGMENT */
                                ))
                              ]),
                              _: 2
                              /* DYNAMIC */
                            },
                            1024
                            /* DYNAMIC_SLOTS */
                          )
                        ]),
                        _: 2
                        /* DYNAMIC */
                      },
                      1024
                      /* DYNAMIC_SLOTS */
                    )) : vue.createCommentVNode("v-if", true)
                  ]);
                }),
                128
                /* KEYED_FRAGMENT */
              )),
              vue.createVNode(_component_up_loadmore, {
                status: $setup.state.loadStatus
              }, null, 8, ["status"])
            ],
            32
            /* NEED_HYDRATION */
          )) : (vue.openBlock(), vue.createBlock($setup["Empty"], {
            key: 1,
            text: "暂无签到记录"
          }))
        ],
        64
        /* STABLE_FRAGMENT */
      )) : vue.createCommentVNode("v-if", true),
      $setup.state.selectTab == "1" ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 1 },
        [
          $setup.state.list.length ? (vue.openBlock(), vue.createElementBlock(
            "scroll-view",
            {
              key: 0,
              class: "h-[90vh]",
              "scroll-y": "",
              onScrolltolower: $setup.scrolltolower
            },
            [
              (vue.openBlock(true), vue.createElementBlock(
                vue.Fragment,
                null,
                vue.renderList($setup.state.list, (item) => {
                  return vue.openBlock(), vue.createElementBlock("view", {
                    class: "relative text-[#666] bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px]",
                    key: item,
                    onClick: ($event) => $setup.toDetail(item)
                  }, [
                    vue.createElementVNode(
                      "view",
                      {
                        class: "absolute right-0 top-0 px-[10px] py-[4px] rounded-[4px]",
                        style: vue.normalizeStyle({ color: $setup.state.colorObj[item.type], background: $setup.state.bgcolorObj[item.type] })
                      },
                      vue.toDisplayString($setup.state.appealStatusObj[item.type]),
                      5
                      /* TEXT, STYLE */
                    ),
                    vue.createElementVNode(
                      "view",
                      { class: "font-bold text-[18px] text-[#333]" },
                      vue.toDisplayString(item.nickName + "提交的签到申诉"),
                      1
                      /* TEXT */
                    ),
                    vue.createElementVNode(
                      "view",
                      { class: "my-[10px]" },
                      vue.toDisplayString(item.applyTime),
                      1
                      /* TEXT */
                    ),
                    vue.createElementVNode(
                      "view",
                      { class: "my-[5px]" },
                      " 签到时间：" + vue.toDisplayString(item.signTime),
                      1
                      /* TEXT */
                    ),
                    vue.createElementVNode(
                      "view",
                      { class: "my-[5px]" },
                      " 异常类型：" + vue.toDisplayString($setup.state.exceptionTypeObj[item.exceptionType]),
                      1
                      /* TEXT */
                    ),
                    vue.createElementVNode(
                      "view",
                      { class: "my-[5px]" },
                      " 申诉原因：" + vue.toDisplayString(item.appealReason),
                      1
                      /* TEXT */
                    )
                  ], 8, ["onClick"]);
                }),
                128
                /* KEYED_FRAGMENT */
              )),
              vue.createVNode(_component_up_loadmore, {
                status: $setup.state.loadStatus
              }, null, 8, ["status"])
            ],
            32
            /* NEED_HYDRATION */
          )) : (vue.openBlock(), vue.createBlock($setup["Empty"], {
            key: 1,
            text: "暂无申诉记录"
          }))
        ],
        64
        /* STABLE_FRAGMENT */
      )) : vue.createCommentVNode("v-if", true),
      $setup.userStore.userInfo.type == "5" ? (vue.openBlock(), vue.createBlock(_component_up_tabbar, {
        key: 2,
        value: $setup.state.selectTab,
        onChange: $setup.change
      }, {
        default: vue.withCtx(() => [
          vue.createVNode(_component_up_tabbar_item, {
            text: "统计",
            icon: "home",
            name: "0"
          }),
          vue.createVNode(_component_up_tabbar_item, {
            text: "申诉",
            icon: "email",
            name: "1"
          })
        ]),
        _: 1
        /* STABLE */
      }, 8, ["value"])) : vue.createCommentVNode("v-if", true),
      $setup.userStore.userInfo.type == "3" ? (vue.openBlock(), vue.createBlock(_component_up_tabbar, {
        key: 3,
        value: $setup.state.selectTab,
        onChange: $setup.change
      }, {
        default: vue.withCtx(() => [
          vue.createVNode(_component_up_tabbar_item, {
            text: "签到记录",
            icon: "home",
            name: "0"
          }),
          vue.createVNode(_component_up_tabbar_item, {
            text: "签到申诉",
            icon: "email",
            name: "1"
          })
        ]),
        _: 1
        /* STABLE */
      }, 8, ["value"])) : vue.createCommentVNode("v-if", true)
    ]);
  }
  const PagesSignInIndex = /* @__PURE__ */ _export_sfc(_sfc_main$J, [["render", _sfc_render$I], ["__scopeId", "data-v-a99430f6"], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/signIn/index.vue"]]);
  function pickExclude(obj, keys) {
    if (!["[object Object]", "[object File]"].includes(Object.prototype.toString.call(obj))) {
      return {};
    }
    return Object.keys(obj).reduce((prev, key) => {
      if (!keys.includes(key)) {
        prev[key] = obj[key];
      }
      return prev;
    }, {});
  }
  function formatImage(res) {
    return res.tempFiles.map((item) => ({
      ...pickExclude(item, ["path"]),
      type: "image",
      url: item.path,
      thumb: item.path,
      size: item.size
    }));
  }
  function formatVideo(res) {
    return [
      {
        ...pickExclude(res, ["tempFilePath", "thumbTempFilePath", "errMsg"]),
        type: "video",
        url: res.tempFilePath,
        thumb: res.thumbTempFilePath,
        size: res.size
      }
    ];
  }
  function chooseFile({
    accept,
    multiple,
    capture,
    compressed,
    maxDuration,
    sizeType,
    camera,
    maxCount,
    extension
  }) {
    return new Promise((resolve, reject) => {
      switch (accept) {
        case "image":
          uni.chooseImage({
            count: multiple ? Math.min(maxCount, 9) : 1,
            sourceType: capture,
            sizeType,
            success: (res) => resolve(formatImage(res)),
            fail: reject
          });
          break;
        case "video":
          uni.chooseVideo({
            sourceType: capture,
            compressed,
            maxDuration,
            camera,
            success: (res) => resolve(formatVideo(res)),
            fail: reject
          });
          break;
      }
    });
  }
  const mixinUpload = {
    watch: {
      // 监听accept的变化，判断是否符合个平台要求
      // 只有微信小程序才支持选择媒体，文件类型，所以这里做一个判断提示
      accept: {
        immediate: true,
        handler(val) {
          if (val === "all" || val === "media") {
            error("只有微信小程序才支持把accept配置为all、media之一");
          }
          if (val === "file") {
            error("只有微信小程序和H5(HX2.9.9)才支持把accept配置为file");
          }
        }
      }
    }
  };
  const props$4 = defineMixin({
    props: {
      // 接受的文件类型, 可选值为all media image file video
      accept: {
        type: String,
        default: () => props$C.upload.accept
      },
      extension: {
        type: Array,
        default: () => props$C.upload.extension
      },
      // 	图片或视频拾取模式，当accept为image类型时设置capture可选额外camera可以直接调起摄像头
      capture: {
        type: [String, Array],
        default: () => props$C.upload.capture
      },
      // 当accept为video时生效，是否压缩视频，默认为true
      compressed: {
        type: Boolean,
        default: () => props$C.upload.compressed
      },
      // 当accept为video时生效，可选值为back或front
      camera: {
        type: String,
        default: () => props$C.upload.camera
      },
      // 当accept为video时生效，拍摄视频最长拍摄时间，单位秒
      maxDuration: {
        type: Number,
        default: () => props$C.upload.maxDuration
      },
      // 上传区域的图标，只能内置图标
      uploadIcon: {
        type: String,
        default: () => props$C.upload.uploadIcon
      },
      // 上传区域的图标的颜色，默认
      uploadIconColor: {
        type: String,
        default: () => props$C.upload.uploadIconColor
      },
      // 是否开启文件读取前事件
      useBeforeRead: {
        type: Boolean,
        default: () => props$C.upload.useBeforeRead
      },
      // 读取后的处理函数
      afterRead: {
        type: Function,
        default: null
      },
      // 读取前的处理函数
      beforeRead: {
        type: Function,
        default: null
      },
      // 是否显示组件自带的图片预览功能
      previewFullImage: {
        type: Boolean,
        default: () => props$C.upload.previewFullImage
      },
      // 最大上传数量
      maxCount: {
        type: [String, Number],
        default: () => props$C.upload.maxCount
      },
      // 是否启用
      disabled: {
        type: Boolean,
        default: () => props$C.upload.disabled
      },
      // 预览上传的图片时的裁剪模式，和image组件mode属性一致
      imageMode: {
        type: String,
        default: () => props$C.upload.imageMode
      },
      // 标识符，可以在回调函数的第二项参数中获取
      name: {
        type: String,
        default: () => props$C.upload.name
      },
      // 所选的图片的尺寸, 可选值为original compressed
      sizeType: {
        type: Array,
        default: () => props$C.upload.sizeType
      },
      // 是否开启图片多选，部分安卓机型不支持
      multiple: {
        type: Boolean,
        default: () => props$C.upload.multiple
      },
      // 是否展示删除按钮
      deletable: {
        type: Boolean,
        default: () => props$C.upload.deletable
      },
      // 文件大小限制，单位为byte
      maxSize: {
        type: [String, Number],
        default: () => props$C.upload.maxSize
      },
      // 显示已上传的文件列表
      fileList: {
        type: Array,
        default: () => props$C.upload.fileList
      },
      // 上传区域的提示文字
      uploadText: {
        type: String,
        default: () => props$C.upload.uploadText
      },
      // 内部预览图片区域和选择图片按钮的区域宽度
      width: {
        type: [String, Number],
        default: () => props$C.upload.width
      },
      // 内部预览图片区域和选择图片按钮的区域高度
      height: {
        type: [String, Number],
        default: () => props$C.upload.height
      },
      // 是否在上传完成后展示预览图
      previewImage: {
        type: Boolean,
        default: () => props$C.upload.previewImage
      }
    }
  });
  const _sfc_main$I = {
    name: "u-upload",
    mixins: [mpMixin, mixin, mixinUpload, props$4],
    data() {
      return {
        lists: [],
        isInCount: true
      };
    },
    watch: {
      // 监听文件列表的变化，重新整理内部数据
      fileList: {
        handler() {
          this.formatFileList();
        },
        immediate: true,
        deep: true
      },
      deletable(newVal) {
        this.formatFileList();
      },
      maxCount(newVal) {
        this.formatFileList();
      },
      accept(newVal) {
        this.formatFileList();
      }
    },
    emits: ["error", "beforeRead", "oversize", "afterRead", "delete", "clickPreview"],
    methods: {
      addUnit,
      addStyle,
      formatFileList() {
        const {
          fileList = [],
          maxCount
        } = this;
        const lists = fileList.map(
          (item) => Object.assign(Object.assign({}, item), {
            // 如果item.url为本地选择的blob文件的话，无法判断其为video还是image，此处优先通过accept做判断处理
            isImage: this.accept === "image" || test.image(item.url || item.thumb),
            isVideo: this.accept === "video" || test.video(item.url || item.thumb),
            deletable: typeof item.deletable === "boolean" ? item.deletable : this.deletable
          })
        );
        this.lists = lists;
        this.isInCount = lists.length < maxCount;
      },
      chooseFile() {
        const {
          maxCount,
          multiple,
          lists,
          disabled
        } = this;
        if (disabled)
          return;
        let capture;
        try {
          capture = test.array(this.capture) ? this.capture : this.capture.split(",");
        } catch (e) {
          capture = [];
        }
        chooseFile(
          Object.assign({
            accept: this.accept,
            extension: this.extension,
            multiple: this.multiple,
            capture,
            compressed: this.compressed,
            maxDuration: this.maxDuration,
            sizeType: this.sizeType,
            camera: this.camera
          }, {
            maxCount: maxCount - lists.length
          })
        ).then((res) => {
          this.onBeforeRead(multiple ? res : res[0]);
        }).catch((error2) => {
          this.$emit("error", error2);
        });
      },
      // 文件读取之前
      onBeforeRead(file) {
        const {
          beforeRead,
          useBeforeRead
        } = this;
        let res = true;
        if (test.func(beforeRead)) {
          res = beforeRead(file, this.getDetail());
        }
        if (useBeforeRead) {
          res = new Promise((resolve, reject) => {
            this.$emit(
              "beforeRead",
              Object.assign(Object.assign({
                file
              }, this.getDetail()), {
                callback: (ok) => {
                  ok ? resolve() : reject();
                }
              })
            );
          });
        }
        if (!res) {
          return;
        }
        if (test.promise(res)) {
          res.then((data) => this.onAfterRead(data || file));
        } else {
          this.onAfterRead(file);
        }
      },
      getDetail(index2) {
        return {
          name: this.name,
          index: index2 == null ? this.fileList.length : index2
        };
      },
      onAfterRead(file) {
        const {
          maxSize,
          afterRead
        } = this;
        const oversize = Array.isArray(file) ? file.some((item) => item.size > maxSize) : file.size > maxSize;
        if (oversize) {
          this.$emit("oversize", Object.assign({
            file
          }, this.getDetail()));
          return;
        }
        if (typeof afterRead === "function") {
          afterRead(file, this.getDetail());
        }
        this.$emit("afterRead", Object.assign({
          file
        }, this.getDetail()));
      },
      deleteItem(index2) {
        this.$emit(
          "delete",
          Object.assign(Object.assign({}, this.getDetail(index2)), {
            file: this.fileList[index2]
          })
        );
      },
      // 预览图片
      onPreviewImage(previewItem, index2) {
        if (!previewItem.isImage || !this.previewFullImage)
          return;
        let current = 0;
        const urls = [];
        let imageIndex = 0;
        for (var i = 0; i < this.lists.length; i++) {
          const item = this.lists[i];
          if (item.isImage || item.type && item.type === "image") {
            urls.push(item.url || item.thumb);
            if (i === index2) {
              current = imageIndex;
            }
            imageIndex += 1;
          }
        }
        if (urls.length < 1) {
          return;
        }
        uni.previewImage({
          urls,
          current,
          fail() {
            toast("预览图片失败");
          }
        });
      },
      onPreviewVideo(index2) {
        if (!this.previewFullImage)
          return;
        const sources = [];
        for (var i = 0; i < this.lists.length; i++) {
          const item = this.lists[i];
          if (item.isVideo || item.type && item.type === "video") {
            sources.push(Object.assign(Object.assign({}, item), {
              type: "video"
            }));
          }
        }
        if (sources.length < 1) {
          return;
        }
      },
      onClickPreview(item, index2) {
        if (!this.previewFullImage)
          return;
        switch (item.type) {
          case "video":
            this.onPreviewVideo(index2);
            break;
        }
        this.$emit(
          "clickPreview",
          Object.assign(Object.assign({}, item), this.getDetail(index2))
        );
      }
    }
  };
  function _sfc_render$H(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    const _component_u_loading_icon = resolveEasycom(vue.resolveDynamicComponent("u-loading-icon"), __easycom_1$6);
    return vue.openBlock(), vue.createElementBlock(
      "view",
      {
        class: "u-upload",
        style: vue.normalizeStyle([$options.addStyle(_ctx.customStyle)])
      },
      [
        vue.createElementVNode("view", { class: "u-upload__wrap" }, [
          _ctx.previewImage ? (vue.openBlock(true), vue.createElementBlock(
            vue.Fragment,
            { key: 0 },
            vue.renderList($data.lists, (item, index2) => {
              return vue.openBlock(), vue.createElementBlock("view", {
                class: "u-upload__wrap__preview",
                key: index2
              }, [
                item.isImage || item.type && item.type === "image" ? (vue.openBlock(), vue.createElementBlock("image", {
                  key: 0,
                  src: item.thumb || item.url,
                  mode: _ctx.imageMode,
                  class: "u-upload__wrap__preview__image",
                  onClick: ($event) => $options.onPreviewImage(item, index2),
                  style: vue.normalizeStyle([{
                    width: $options.addUnit(_ctx.width),
                    height: $options.addUnit(_ctx.height)
                  }])
                }, null, 12, ["src", "mode", "onClick"])) : (vue.openBlock(), vue.createElementBlock("view", {
                  key: 1,
                  class: "u-upload__wrap__preview__other",
                  onClick: ($event) => $options.onClickPreview(item, index2)
                }, [
                  vue.createVNode(_component_u_icon, {
                    color: "#80CBF9",
                    size: "26",
                    name: item.isVideo || item.type && item.type === "video" ? "movie" : "folder"
                  }, null, 8, ["name"]),
                  vue.createElementVNode(
                    "text",
                    { class: "u-upload__wrap__preview__other__text" },
                    vue.toDisplayString(item.isVideo || item.type && item.type === "video" ? "视频" : "文件"),
                    1
                    /* TEXT */
                  )
                ], 8, ["onClick"])),
                item.status === "uploading" || item.status === "failed" ? (vue.openBlock(), vue.createElementBlock("view", {
                  key: 2,
                  class: "u-upload__status"
                }, [
                  vue.createElementVNode("view", { class: "u-upload__status__icon" }, [
                    item.status === "failed" ? (vue.openBlock(), vue.createBlock(_component_u_icon, {
                      key: 0,
                      name: "close-circle",
                      color: "#ffffff",
                      size: "25"
                    })) : (vue.openBlock(), vue.createBlock(_component_u_loading_icon, {
                      key: 1,
                      size: "22",
                      mode: "circle",
                      color: "#ffffff"
                    }))
                  ]),
                  item.message ? (vue.openBlock(), vue.createElementBlock(
                    "text",
                    {
                      key: 0,
                      class: "u-upload__status__message"
                    },
                    vue.toDisplayString(item.message),
                    1
                    /* TEXT */
                  )) : vue.createCommentVNode("v-if", true)
                ])) : vue.createCommentVNode("v-if", true),
                item.status !== "uploading" && (_ctx.deletable || item.deletable) ? (vue.openBlock(), vue.createElementBlock("view", {
                  key: 3,
                  class: "u-upload__deletable",
                  onClick: vue.withModifiers(($event) => $options.deleteItem(index2), ["stop"])
                }, [
                  vue.createElementVNode("view", { class: "u-upload__deletable__icon" }, [
                    vue.createVNode(_component_u_icon, {
                      name: "close",
                      color: "#ffffff",
                      size: "10"
                    })
                  ])
                ], 8, ["onClick"])) : vue.createCommentVNode("v-if", true),
                item.status === "success" ? (vue.openBlock(), vue.createElementBlock("view", {
                  key: 4,
                  class: "u-upload__success"
                }, [
                  vue.createElementVNode("view", { class: "u-upload__success__icon" }, [
                    vue.createVNode(_component_u_icon, {
                      name: "checkmark",
                      color: "#ffffff",
                      size: "12"
                    })
                  ])
                ])) : vue.createCommentVNode("v-if", true)
              ]);
            }),
            128
            /* KEYED_FRAGMENT */
          )) : vue.createCommentVNode("v-if", true),
          $data.isInCount ? (vue.openBlock(), vue.createElementBlock(
            vue.Fragment,
            { key: 1 },
            [
              _ctx.$slots.trigger ? (vue.openBlock(), vue.createElementBlock("view", {
                key: 0,
                onClick: _cache[0] || (_cache[0] = (...args) => $options.chooseFile && $options.chooseFile(...args))
              }, [
                vue.renderSlot(_ctx.$slots, "trigger", {}, void 0, true)
              ])) : !_ctx.$slots.trigger && (_ctx.$slots.default || _ctx.$slots.$default) ? (vue.openBlock(), vue.createElementBlock("view", {
                key: 1,
                onClick: _cache[1] || (_cache[1] = (...args) => $options.chooseFile && $options.chooseFile(...args))
              }, [
                vue.renderSlot(_ctx.$slots, "default", {}, void 0, true)
              ])) : (vue.openBlock(), vue.createElementBlock("view", {
                key: 2,
                class: vue.normalizeClass(["u-upload__button", [_ctx.disabled && "u-upload__button--disabled"]]),
                "hover-class": !_ctx.disabled ? "u-upload__button--hover" : "",
                "hover-stay-time": "150",
                onClick: _cache[2] || (_cache[2] = (...args) => $options.chooseFile && $options.chooseFile(...args)),
                style: vue.normalizeStyle([{
                  width: $options.addUnit(_ctx.width),
                  height: $options.addUnit(_ctx.height)
                }])
              }, [
                vue.createVNode(_component_u_icon, {
                  name: _ctx.uploadIcon,
                  size: "26",
                  color: _ctx.uploadIconColor
                }, null, 8, ["name", "color"]),
                _ctx.uploadText ? (vue.openBlock(), vue.createElementBlock(
                  "text",
                  {
                    key: 0,
                    class: "u-upload__button__text"
                  },
                  vue.toDisplayString(_ctx.uploadText),
                  1
                  /* TEXT */
                )) : vue.createCommentVNode("v-if", true)
              ], 14, ["hover-class"]))
            ],
            64
            /* STABLE_FRAGMENT */
          )) : vue.createCommentVNode("v-if", true)
        ])
      ],
      4
      /* STYLE */
    );
  }
  const __easycom_1$2 = /* @__PURE__ */ _export_sfc(_sfc_main$I, [["render", _sfc_render$H], ["__scopeId", "data-v-c8491d64"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-upload/u-upload.vue"]]);
  const props$3 = defineMixin({
    props: {
      // 输入框的内容
      value: {
        type: [String, Number],
        default: () => props$C.textarea.value
      },
      // 输入框的内容
      modelValue: {
        type: [String, Number],
        default: () => props$C.textarea.value
      },
      // 输入框为空时占位符
      placeholder: {
        type: [String, Number],
        default: () => props$C.textarea.placeholder
      },
      // 指定placeholder的样式类，注意页面或组件的style中写了scoped时，需要在类名前写/deep/
      placeholderClass: {
        type: String,
        default: () => props$C.input.placeholderClass
      },
      // 指定placeholder的样式
      placeholderStyle: {
        type: [String, Object],
        default: () => props$C.input.placeholderStyle
      },
      // 输入框高度
      height: {
        type: [String, Number],
        default: () => props$C.textarea.height
      },
      // 设置键盘右下角按钮的文字，仅微信小程序，App-vue和H5有效
      confirmType: {
        type: String,
        default: () => props$C.textarea.confirmType
      },
      // 是否禁用
      disabled: {
        type: Boolean,
        default: () => props$C.textarea.disabled
      },
      // 是否显示统计字数
      count: {
        type: Boolean,
        default: () => props$C.textarea.count
      },
      // 是否自动获取焦点，nvue不支持，H5取决于浏览器的实现
      focus: {
        type: Boolean,
        default: () => props$C.textarea.focus
      },
      // 是否自动增加高度
      autoHeight: {
        type: Boolean,
        default: () => props$C.textarea.autoHeight
      },
      // 如果textarea是在一个position:fixed的区域，需要显示指定属性fixed为true
      fixed: {
        type: Boolean,
        default: () => props$C.textarea.fixed
      },
      // 指定光标与键盘的距离
      cursorSpacing: {
        type: Number,
        default: () => props$C.textarea.cursorSpacing
      },
      // 指定focus时的光标位置
      cursor: {
        type: [String, Number],
        default: () => props$C.textarea.cursor
      },
      // 是否显示键盘上方带有”完成“按钮那一栏，
      showConfirmBar: {
        type: Boolean,
        default: () => props$C.textarea.showConfirmBar
      },
      // 光标起始位置，自动聚焦时有效，需与selection-end搭配使用
      selectionStart: {
        type: Number,
        default: () => props$C.textarea.selectionStart
      },
      // 光标结束位置，自动聚焦时有效，需与selection-start搭配使用
      selectionEnd: {
        type: Number,
        default: () => props$C.textarea.selectionEnd
      },
      // 键盘弹起时，是否自动上推页面
      adjustPosition: {
        type: Boolean,
        default: () => props$C.textarea.adjustPosition
      },
      // 是否去掉 iOS 下的默认内边距，只微信小程序有效
      disableDefaultPadding: {
        type: Boolean,
        default: () => props$C.textarea.disableDefaultPadding
      },
      // focus时，点击页面的时候不收起键盘，只微信小程序有效
      holdKeyboard: {
        type: Boolean,
        default: () => props$C.textarea.holdKeyboard
      },
      // 最大输入长度，设置为 -1 的时候不限制最大长度
      maxlength: {
        type: [String, Number],
        default: () => props$C.textarea.maxlength
      },
      // 边框类型，surround-四周边框，bottom-底部边框
      border: {
        type: String,
        default: () => props$C.textarea.border
      },
      // 用于处理或者过滤输入框内容的方法
      formatter: {
        type: [Function, null],
        default: () => props$C.textarea.formatter
      },
      // 是否忽略组件内对文本合成系统事件的处理
      ignoreCompositionEvent: {
        type: Boolean,
        default: true
      }
    }
  });
  const _sfc_main$H = {
    name: "u-textarea",
    mixins: [mpMixin, mixin, props$3],
    data() {
      return {
        // 输入框的值
        innerValue: "",
        // 是否处于获得焦点状态
        focused: false,
        // value是否第一次变化，在watch中，由于加入immediate属性，会在第一次触发，此时不应该认为value发生了变化
        firstChange: true,
        // value绑定值的变化是由内部还是外部引起的
        changeFromInner: false,
        // 过滤处理方法
        innerFormatter: (value2) => value2
      };
    },
    created() {
    },
    watch: {
      modelValue: {
        immediate: true,
        handler(newVal, oldVal) {
          this.innerValue = newVal;
          this.firstChange = false;
          this.changeFromInner = false;
        }
      }
    },
    computed: {
      // 组件的类名
      textareaClass() {
        let classes = [], { border, disabled } = this;
        border === "surround" && (classes = classes.concat(["u-border", "u-textarea--radius"]));
        border === "bottom" && (classes = classes.concat([
          "u-border-bottom",
          "u-textarea--no-radius"
        ]));
        disabled && classes.push("u-textarea--disabled");
        return classes.join(" ");
      },
      // 组件的样式
      textareaStyle() {
        const style = {};
        return deepMerge$2(style, addStyle(this.customStyle));
      }
    },
    emits: ["update:modelValue", "linechange", "focus", "blur", "change", "confirm", "keyboardheightchange"],
    methods: {
      addStyle,
      addUnit,
      // 在微信小程序中，不支持将函数当做props参数，故只能通过ref形式调用
      setFormatter(e) {
        this.innerFormatter = e;
      },
      onFocus(e) {
        this.$emit("focus", e);
      },
      onBlur(e) {
        this.$emit("blur", e);
        formValidate(this, "blur");
      },
      onLinechange(e) {
        this.$emit("linechange", e);
      },
      onInput(e) {
        let { value: value2 = "" } = e.detail || {};
        const formatter = this.formatter || this.innerFormatter;
        const formatValue = formatter(value2);
        this.innerValue = value2;
        this.$nextTick(() => {
          this.innerValue = formatValue;
          this.valueChange();
        });
      },
      // 内容发生变化，进行处理
      valueChange() {
        const value2 = this.innerValue;
        this.$nextTick(() => {
          this.$emit("update:modelValue", value2);
          this.changeFromInner = true;
          this.$emit("change", value2);
          formValidate(this, "change");
        });
      },
      onConfirm(e) {
        this.$emit("confirm", e);
      },
      onKeyboardheightchange(e) {
        this.$emit("keyboardheightchange", e);
      }
    }
  };
  function _sfc_render$G(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock(
      "view",
      {
        class: vue.normalizeClass(["u-textarea", $options.textareaClass]),
        style: vue.normalizeStyle([$options.textareaStyle])
      },
      [
        vue.createElementVNode("textarea", {
          class: "u-textarea__field",
          value: $data.innerValue,
          style: vue.normalizeStyle({ height: $options.addUnit(_ctx.height) }),
          placeholder: _ctx.placeholder,
          "placeholder-style": $options.addStyle(_ctx.placeholderStyle, "string"),
          "placeholder-class": _ctx.placeholderClass,
          disabled: _ctx.disabled,
          focus: _ctx.focus,
          autoHeight: _ctx.autoHeight,
          fixed: _ctx.fixed,
          cursorSpacing: _ctx.cursorSpacing,
          cursor: _ctx.cursor,
          showConfirmBar: _ctx.showConfirmBar,
          selectionStart: _ctx.selectionStart,
          selectionEnd: _ctx.selectionEnd,
          adjustPosition: _ctx.adjustPosition,
          disableDefaultPadding: _ctx.disableDefaultPadding,
          holdKeyboard: _ctx.holdKeyboard,
          maxlength: _ctx.maxlength,
          "confirm-type": _ctx.confirmType,
          ignoreCompositionEvent: _ctx.ignoreCompositionEvent,
          onFocus: _cache[0] || (_cache[0] = (...args) => $options.onFocus && $options.onFocus(...args)),
          onBlur: _cache[1] || (_cache[1] = (...args) => $options.onBlur && $options.onBlur(...args)),
          onLinechange: _cache[2] || (_cache[2] = (...args) => $options.onLinechange && $options.onLinechange(...args)),
          onInput: _cache[3] || (_cache[3] = (...args) => $options.onInput && $options.onInput(...args)),
          onConfirm: _cache[4] || (_cache[4] = (...args) => $options.onConfirm && $options.onConfirm(...args)),
          onKeyboardheightchange: _cache[5] || (_cache[5] = (...args) => $options.onKeyboardheightchange && $options.onKeyboardheightchange(...args))
        }, null, 44, ["value", "placeholder", "placeholder-style", "placeholder-class", "disabled", "focus", "autoHeight", "fixed", "cursorSpacing", "cursor", "showConfirmBar", "selectionStart", "selectionEnd", "adjustPosition", "disableDefaultPadding", "holdKeyboard", "maxlength", "confirm-type", "ignoreCompositionEvent"]),
        _ctx.count ? (vue.openBlock(), vue.createElementBlock(
          "text",
          {
            key: 0,
            class: "u-textarea__count",
            style: vue.normalizeStyle({
              "background-color": _ctx.disabled ? "transparent" : "#fff"
            })
          },
          vue.toDisplayString($data.innerValue.length) + "/" + vue.toDisplayString(_ctx.maxlength),
          5
          /* TEXT, STYLE */
        )) : vue.createCommentVNode("v-if", true)
      ],
      6
      /* CLASS, STYLE */
    );
  }
  const __easycom_2 = /* @__PURE__ */ _export_sfc(_sfc_main$H, [["render", _sfc_render$G], ["__scopeId", "data-v-b6c174a6"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-textarea/u-textarea.vue"]]);
  const _sfc_main$G = {
    __name: "Description",
    props: {
      label: {
        type: String,
        default: ""
      },
      value: {
        type: String,
        default: ""
      },
      bold: {
        type: Boolean,
        default: false
      }
    },
    setup(__props, { expose: __expose }) {
      __expose();
      const props2 = __props;
      const __returned__ = { props: props2 };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$F(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock("view", { class: "" }, [
      vue.createElementVNode(
        "view",
        {
          class: "text-[#999] my-[16px]",
          style: vue.normalizeStyle({
            color: $props.bold ? "#000" : ""
          })
        },
        [
          vue.renderSlot(_ctx.$slots, "label", {}, () => [
            vue.createTextVNode(
              vue.toDisplayString($props.label),
              1
              /* TEXT */
            )
          ])
        ],
        4
        /* STYLE */
      ),
      vue.createElementVNode("view", { class: "my-[16px] font-bold text-[#333]" }, [
        vue.renderSlot(_ctx.$slots, "value", {}, () => [
          vue.createTextVNode(
            vue.toDisplayString($props.value),
            1
            /* TEXT */
          )
        ])
      ])
    ]);
  }
  const Description = /* @__PURE__ */ _export_sfc(_sfc_main$G, [["render", _sfc_render$F], ["__file", "C:/Users/25576/Desktop/code/ds-move/components/Description.vue"]]);
  const _sfc_main$F = {
    __name: "detail",
    setup(__props, { expose: __expose }) {
      __expose();
      const userStore = useUserStore();
      const detailInfo = vue.ref({});
      const state = vue.reactive({
        appealRecordId: "",
        auditOpinion: "",
        exceptionTypeObj: {
          "0": "定位异常"
        },
        statusImgObj: {
          0: "../../../static/image/pending.png",
          1: "../../../static/image/agreed.png",
          2: "../../../static/image/refused.png"
        }
      });
      const onSubmit = async (auditResult) => {
        const {
          retCode,
          retMessage
        } = await uni.Request.handleAppealRecord({
          appealRecordId: state.appealRecordId,
          auditOpinion: state.auditOpinion,
          auditResult
        });
        if (retCode == "000") {
          uni.showToast({
            icon: "none",
            title: retMessage
          });
          uni.navigateBack();
        }
      };
      onLoad(async (e) => {
        state.appealRecordId = e.id;
        ({
          "3": uni.Request.appealRecordDetail,
          "5": uni.Request.getSignAppealInfo
        });
        const {
          retCode,
          result
        } = await uni.Request.getSignAppealInfo({
          signAppealId: e.id
        });
        if (retCode == "000")
          detailInfo.value = result;
      });
      const __returned__ = { userStore, detailInfo, state, onSubmit, get Description() {
        return Description;
      }, reactive: vue.reactive, ref: vue.ref, get onLoad() {
        return onLoad;
      }, get useUserStore() {
        return useUserStore;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$E(_ctx, _cache, $props, $setup, $data, $options) {
    var _a;
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    const _component_up_upload = resolveEasycom(vue.resolveDynamicComponent("up-upload"), __easycom_1$2);
    const _component_up_textarea = resolveEasycom(vue.resolveDynamicComponent("up-textarea"), __easycom_2);
    const _component_up_button = resolveEasycom(vue.resolveDynamicComponent("up-button"), __easycom_5$1);
    return vue.openBlock(), vue.createElementBlock("view", { class: "p-[16px] bg-white relative" }, [
      vue.createVNode(_component_u_icon, {
        name: $setup.state.statusImgObj[$setup.detailInfo.auditStatus || $setup.detailInfo.appealStatus],
        class: "absolute right-[20px] top-[20px]",
        size: "60"
      }, null, 8, ["name"]),
      vue.createVNode($setup["Description"], {
        label: "申诉人",
        value: $setup.detailInfo.appealName || $setup.detailInfo.nickName
      }, null, 8, ["value"]),
      $setup.userStore.userInfo.type == "5" ? (vue.openBlock(), vue.createBlock($setup["Description"], {
        key: 0,
        label: "签到时间",
        value: $setup.detailInfo.signTime
      }, null, 8, ["value"])) : vue.createCommentVNode("v-if", true),
      $setup.userStore.userInfo.type == "3" ? (vue.openBlock(), vue.createBlock($setup["Description"], {
        key: 1,
        label: "提交时间",
        value: $setup.detailInfo.appealTime
      }, null, 8, ["value"])) : vue.createCommentVNode("v-if", true),
      $setup.userStore.userInfo.type == "3" ? (vue.openBlock(), vue.createBlock($setup["Description"], {
        key: 2,
        label: "申诉事件",
        value: $setup.detailInfo.appealEvent
      }, null, 8, ["value"])) : vue.createCommentVNode("v-if", true),
      $setup.userStore.userInfo.type == "5" ? (vue.openBlock(), vue.createBlock($setup["Description"], {
        key: 3,
        label: "异常类型",
        value: $setup.state.exceptionTypeObj[$setup.detailInfo.exceptionType]
      }, null, 8, ["value"])) : vue.createCommentVNode("v-if", true),
      vue.createVNode($setup["Description"], {
        label: "申诉原因",
        value: $setup.detailInfo.appealReason
      }, null, 8, ["value"]),
      ((_a = $setup.detailInfo.fileList) == null ? void 0 : _a.length) ? (vue.openBlock(), vue.createBlock(_component_up_upload, {
        key: 4,
        fileList: $setup.detailInfo.fileList,
        name: "1",
        deletable: false,
        maxCount: 3
      }, {
        default: vue.withCtx(() => [
          vue.createElementVNode("view", { class: "" })
        ]),
        _: 1
        /* STABLE */
      }, 8, ["fileList"])) : vue.createCommentVNode("v-if", true),
      vue.createVNode($setup["Description"], {
        label: "审批人",
        value: ($setup.detailInfo.auditName || $setup.detailInfo.approvalName) + ($setup.detailInfo.job ? " (检察官)" : " (民警)")
      }, null, 8, ["value"]),
      [1, 2].includes($setup.detailInfo.auditStatus) || [1, 2].includes($setup.detailInfo.appealStatus) ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 5 },
        [
          vue.createVNode($setup["Description"], {
            label: "审批时间",
            value: $setup.detailInfo.auditTime || $setup.detailInfo.approvalTime
          }, null, 8, ["value"]),
          $setup.userStore.userInfo.type == "3" ? (vue.openBlock(), vue.createBlock($setup["Description"], {
            key: 0,
            label: "审批结果",
            value: $setup.detailInfo.auditResult == "1" ? "通过" : "拒绝"
          }, null, 8, ["value"])) : vue.createCommentVNode("v-if", true),
          $setup.userStore.userInfo.type == "5" ? (vue.openBlock(), vue.createBlock($setup["Description"], {
            key: 1,
            label: "审批结果",
            value: $setup.detailInfo.appealStatus == "1" ? "通过" : "拒绝"
          }, null, 8, ["value"])) : vue.createCommentVNode("v-if", true),
          vue.createVNode($setup["Description"], {
            label: "审批意见",
            value: $setup.detailInfo.auditOpinion || $setup.detailInfo.approvalOpinion
          }, null, 8, ["value"])
        ],
        64
        /* STABLE_FRAGMENT */
      )) : vue.createCommentVNode("v-if", true),
      $setup.detailInfo.auditStatus == "0" && $setup.userStore.userInfo.type == "5" ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 6 },
        [
          vue.createVNode($setup["Description"], {
            label: "审批意见",
            bold: ""
          }, {
            value: vue.withCtx(() => [
              vue.createElementVNode("view", { class: "font-normal" }, [
                vue.createVNode(_component_up_textarea, {
                  modelValue: $setup.state.auditOpinion,
                  "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.state.auditOpinion = $event),
                  placeholder: "请输入审批意见",
                  count: "",
                  maxlength: "200"
                }, null, 8, ["modelValue"])
              ])
            ]),
            _: 1
            /* STABLE */
          }),
          vue.createElementVNode("view", { class: "flex justify-between mt-[40px] gap-10" }, [
            vue.createVNode(_component_up_button, {
              text: "拒绝",
              shape: "circle",
              onClick: _cache[1] || (_cache[1] = ($event) => $setup.onSubmit(2))
            }),
            vue.createVNode(_component_up_button, {
              type: "primary",
              text: "同意",
              shape: "circle",
              onClick: _cache[2] || (_cache[2] = ($event) => $setup.onSubmit(1))
            })
          ])
        ],
        64
        /* STABLE_FRAGMENT */
      )) : vue.createCommentVNode("v-if", true)
    ]);
  }
  const PagesSignInDetail = /* @__PURE__ */ _export_sfc(_sfc_main$F, [["render", _sfc_render$E], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/signIn/detail.vue"]]);
  const _sfc_main$E = {
    __name: "apply",
    setup(__props, { expose: __expose }) {
      __expose();
      const form = vue.reactive({
        signRecordId: "",
        exceptionType: "0",
        approvalAccountId: "",
        auditName: "",
        appealReason: ""
      });
      const formRef = vue.ref("");
      const rules2 = vue.ref({
        appealReason: [{
          type: "string",
          required: true,
          message: "请输入申诉原因",
          trigger: ["blur", "change"]
        }],
        auditName: [{
          type: "string",
          required: true,
          message: "请选择审批人",
          trigger: ["blur", "change"]
        }]
      });
      const onSubmit = async () => {
        const vaild = await formRef.value.validate();
        if (vaild) {
          const {
            retCode,
            retMessage
          } = await uni.Request.saveSignAppeal(form);
          if (retCode == "000") {
            uni.navigateBack();
            uni.showToast({
              icon: "none",
              title: retMessage
            });
          }
        }
      };
      onLoad(async (e) => {
        form.signRecordId = e.id;
        const {
          retCode,
          result
        } = await uni.Request.getPoliceInfo();
        if (retCode == "000") {
          form.auditName = result.approvalName;
          form.approvalAccountId = result.approvalAccountId;
        }
      });
      const __returned__ = { form, formRef, rules: rules2, onSubmit, reactive: vue.reactive, ref: vue.ref, get onLoad() {
        return onLoad;
      }, get Description() {
        return Description;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$D(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_textarea = resolveEasycom(vue.resolveDynamicComponent("up-textarea"), __easycom_2);
    const _component_up_form_item = resolveEasycom(vue.resolveDynamicComponent("up-form-item"), __easycom_1$5);
    const _component_up_form = resolveEasycom(vue.resolveDynamicComponent("up-form"), __easycom_4$2);
    const _component_up_button = resolveEasycom(vue.resolveDynamicComponent("up-button"), __easycom_5$1);
    return vue.openBlock(), vue.createElementBlock("view", { class: "p-[16px] bg-white" }, [
      vue.createVNode($setup["Description"], {
        label: "签到时间",
        value: "2024/11/11 11/11"
      }),
      vue.createVNode($setup["Description"], {
        label: "异常类型",
        value: "定位异常"
      }),
      vue.createVNode(_component_up_form, {
        model: $setup.form,
        rules: $setup.rules,
        ref: "formRef",
        labelPosition: "top",
        labelWidth: "200"
      }, {
        default: vue.withCtx(() => [
          vue.createVNode(_component_up_form_item, {
            label: "申诉原因",
            prop: "appealReason",
            borderBottom: "",
            required: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode(_component_up_textarea, {
                modelValue: $setup.form.appealReason,
                "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.form.appealReason = $event),
                placeholder: "请输入申诉原因",
                count: "",
                maxlength: "200"
              }, null, 8, ["modelValue"])
            ]),
            _: 1
            /* STABLE */
          }),
          vue.createVNode(_component_up_form_item, {
            label: "审批人",
            prop: "auditName",
            borderBottom: "",
            required: ""
          }, {
            default: vue.withCtx(() => [
              vue.createElementVNode(
                "view",
                { class: "" },
                vue.toDisplayString($setup.form.auditName),
                1
                /* TEXT */
              )
            ]),
            _: 1
            /* STABLE */
          })
        ]),
        _: 1
        /* STABLE */
      }, 8, ["model", "rules"]),
      vue.createElementVNode("view", { class: "mt-[60px]" }, [
        vue.createVNode(_component_up_button, {
          type: "primary",
          text: "发起申诉",
          shape: "square",
          onClick: $setup.onSubmit
        })
      ])
    ]);
  }
  const PagesSignInApply = /* @__PURE__ */ _export_sfc(_sfc_main$E, [["render", _sfc_render$D], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/signIn/apply.vue"]]);
  const _sfc_main$D = {
    __name: "index",
    setup(__props, { expose: __expose }) {
      __expose();
      const userStore = useUserStore();
      const state = vue.reactive({
        list: [],
        pageNum: 1,
        loadStatus: "loadmore",
        appTypeObj: {
          0: "离开限制区域"
        },
        colorObj: {
          "0": "#ffaa00",
          "1": "#0055ff",
          "2": "#f00"
        },
        bgcolorObj: {
          "0": "rgb(254,238,177)",
          "1": "rgb(217,234,250)",
          "2": "rgb(247,163,163)"
        },
        statusObj: {
          "0": "待处理",
          "1": "已同意",
          "2": "已拒绝"
        }
      });
      const toApply = () => {
        uni.navigateTo({
          url: "/pages/leave/apply"
        });
      };
      const toDetail = (id) => {
        uni.navigateTo({
          url: "/pages/leave/detail?id=" + id
        });
      };
      const getList = async () => {
        state.loadStatus = "loading";
        let api = {
          "3": uni.Request.leaveListRecordPage,
          "5": uni.Request.leaveListPage
        };
        const {
          retCode,
          result
        } = await api[userStore.userInfo.type]({
          pageSize: "6",
          pageNumber: state.pageNum
        });
        if (retCode == "000") {
          formatAppLog("log", "at pages/leave/index.vue:103", 11, result);
          state.loadStatus = "loadmore";
          if (result && result.records.length) {
            state.list.push(...result.records);
          } else {
            state.loadStatus = "nomore";
          }
          formatAppLog("log", "at pages/leave/index.vue:110", state.list);
        }
      };
      const scrolltolower = () => {
        if (state.loadStatus !== "loadmore")
          return;
        state.pageNum += 1;
        getList();
      };
      onShow(() => {
        state.list = [];
        state.pageNum = 1;
        getList();
        if (userStore.userInfo.type == "3")
          uni.setNavigationBarTitle({
            title: "审批记录"
          });
      });
      const __returned__ = { userStore, state, toApply, toDetail, getList, scrolltolower, reactive: vue.reactive, ref: vue.ref, get useUserStore() {
        return useUserStore;
      }, get onShow() {
        return onShow;
      }, get Empty() {
        return Empty;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$C(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_loadmore = resolveEasycom(vue.resolveDynamicComponent("up-loadmore"), __easycom_1$4);
    const _component_up_button = resolveEasycom(vue.resolveDynamicComponent("up-button"), __easycom_5$1);
    return vue.openBlock(), vue.createElementBlock("view", { class: "overflow-hidden" }, [
      $setup.state.list.length ? (vue.openBlock(), vue.createElementBlock(
        "scroll-view",
        {
          key: 0,
          class: "h-[90vh]",
          "scroll-y": "",
          onScrolltolower: $setup.scrolltolower
        },
        [
          vue.createElementVNode("view", null, [
            (vue.openBlock(true), vue.createElementBlock(
              vue.Fragment,
              null,
              vue.renderList($setup.state.list, (item) => {
                return vue.openBlock(), vue.createElementBlock("view", {
                  class: "relative text-[#666] bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px]",
                  key: item,
                  onClick: ($event) => $setup.toDetail(item.leaveAuditRecordId)
                }, [
                  vue.createElementVNode(
                    "view",
                    {
                      class: "absolute right-0 top-0 px-[10px] py-[4px] rounded-[4px]",
                      style: vue.normalizeStyle({ color: $setup.state.colorObj[item.auditStatus], background: $setup.state.bgcolorObj[item.auditStatus] })
                    },
                    vue.toDisplayString($setup.state.statusObj[item.auditStatus]),
                    5
                    /* TEXT, STYLE */
                  ),
                  vue.createElementVNode(
                    "view",
                    { class: "font-bold text-[18px] text-[#333]" },
                    vue.toDisplayString(`${item.applyName}提交的${$setup.state.appTypeObj[item.applyType]}请假`),
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode(
                    "view",
                    { class: "my-[10px]" },
                    vue.toDisplayString(item.applyTime),
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode(
                    "view",
                    { class: "my-[5px]" },
                    " 开始时间：" + vue.toDisplayString(item.leaveStartTime),
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode(
                    "view",
                    { class: "my-[5px]" },
                    " 结束时间：" + vue.toDisplayString(item.leaveEndTime),
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode(
                    "view",
                    { class: "my-[5px]" },
                    " 时长：" + vue.toDisplayString(item.duration) + "小时 ",
                    1
                    /* TEXT */
                  ),
                  $setup.userStore.userInfo.type == "5" && item.auditStatus == "0" ? (vue.openBlock(), vue.createElementBlock(
                    "view",
                    {
                      key: 0,
                      class: "text-[#ffaa00]"
                    },
                    vue.toDisplayString(item.auditName) + "处理中 ",
                    1
                    /* TEXT */
                  )) : vue.createCommentVNode("v-if", true)
                ], 8, ["onClick"]);
              }),
              128
              /* KEYED_FRAGMENT */
            )),
            vue.createVNode(_component_up_loadmore, {
              status: $setup.state.loadStatus
            }, null, 8, ["status"])
          ])
        ],
        32
        /* NEED_HYDRATION */
      )) : (vue.openBlock(), vue.createBlock($setup["Empty"], {
        key: 1,
        text: "暂无请假记录"
      })),
      $setup.userStore.userInfo.type == "5" ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 2,
        class: "fixed bottom-0 w-full"
      }, [
        vue.createElementVNode("view", { class: "px-[20px]" }, [
          vue.createVNode(_component_up_button, {
            type: "primary",
            text: "请假申请",
            shape: "square",
            onClick: $setup.toApply
          })
        ])
      ])) : vue.createCommentVNode("v-if", true)
    ]);
  }
  const PagesLeaveIndex = /* @__PURE__ */ _export_sfc(_sfc_main$D, [["render", _sfc_render$C], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/leave/index.vue"]]);
  function mitt(n) {
    return { all: n = n || /* @__PURE__ */ new Map(), on: function(t, e) {
      var i = n.get(t);
      i ? i.push(e) : n.set(t, [e]);
    }, off: function(t, e) {
      var i = n.get(t);
      i && (e ? i.splice(i.indexOf(e) >>> 0, 1) : n.set(t, []));
    }, emit: function(t, e) {
      var i = n.get(t);
      i && i.slice().map(function(n2) {
        n2(e);
      }), (i = n.get("*")) && i.slice().map(function(n2) {
        n2(t, e);
      });
    } };
  }
  const eventBus = mitt();
  const _sfc_main$C = {
    __name: "apply",
    setup(__props, { expose: __expose }) {
      __expose();
      const form = vue.reactive({
        applyType: "0",
        applyTypeName: "离开限制区域",
        leaveStartTime1: null,
        leaveEndTime1: null,
        area: [],
        leaveReason: "",
        address: "",
        auditId: "",
        auditName: ""
      });
      const dateRef = vue.ref("");
      const dateRef1 = vue.ref("");
      const formRef = vue.ref("");
      const state = vue.reactive({
        setDefault(value2, type2) {
          if (value2)
            return;
          if (type2) {
            dateRef1.value.updateColumnValue(moment(void 0, 2));
            dateRef1.value.innerValue = getTimestamp();
          } else {
            dateRef.value.updateColumnValue(moment(void 0, 2));
            dateRef.value.innerValue = getTimestamp();
          }
        },
        selectDate() {
          formRef.value.validateField("leaveEndTime1");
          if (form.leaveStartTime1 > form.leaveEndTime1) {
            setTimeout(() => {
              form.leaveEndTime1 = null;
            }, 100);
            uni.showToast({
              icon: "none",
              title: "结束时间不能早于开始时间"
            });
          }
        },
        toMap() {
          uni.navigateTo({
            url: "/pages/map/search"
          });
        }
      });
      const rules2 = vue.ref({
        applyType: [{
          type: "string",
          required: true,
          message: "请选择请假类型",
          trigger: ["blur", "change"]
        }],
        leaveStartTime1: [{
          type: "date",
          required: true,
          message: "请选择开始时间",
          trigger: ["blur", "change"]
        }],
        leaveEndTime1: [{
          type: "date",
          required: true,
          message: "请选择结束时间",
          trigger: ["blur", "change"]
        }],
        area: [{
          type: "array",
          required: true,
          message: "请选择目的地",
          trigger: ["blur", "change"]
        }],
        address: [{
          type: "string",
          required: true,
          message: "请输入详细地址",
          trigger: ["blur", "change"]
        }],
        leaveReason: [{
          type: "string",
          required: true,
          message: "请输入请假事由",
          trigger: ["blur", "change"]
        }],
        auditId: [{
          type: "string",
          required: true,
          message: "请选择审批人",
          trigger: ["blur", "change"]
        }]
      });
      const onSubmit = async () => {
        formatAppLog("log", "at pages/leave/apply.vue:148", form);
        const valid = await formRef.value.validate();
        if (valid) {
          form.provinceCode = form.area[0].districtCode;
          form.cityCode = form.area[1].districtCode;
          form.areaCode = form.area[2].districtCode;
          form.leaveStartTime = moment(form.leaveStartTime1, 7);
          form.leaveEndTime = moment(form.leaveEndTime1, 7);
          const {
            retCode,
            retMessage
          } = await uni.Request.leaveSubmit(form);
          if (retCode == "000") {
            uni.showToast({
              icon: "none",
              title: retMessage
            });
            uni.navigateBack();
          }
        }
      };
      onShow(async () => {
        const {
          retCode,
          result
        } = await uni.Request.listChargeUserByAccountId();
        if (retCode == "000") {
          form.auditName = result.filter((item) => !item.job)[0].nickname;
          form.auditId = result.filter((item) => !item.job)[0].userId;
        }
        eventBus.on("selectArea", (res2) => {
          form.address = res2.province + res2.city + res2.district + res2.name;
          let lon = res2.location.split(",");
          form.positionX = lon[0];
          form.positionY = lon[1];
        });
        let data = await getAddressByCoordinate({
          latitude: form.positionY,
          longitude: form.positionX
        });
        let res = await uni.Request.getAreaAndParentArea({
          districtCode: data.addressComponent.adcode
        });
        formatAppLog("log", "at pages/leave/apply.vue:191", res.result);
      });
      const __returned__ = { form, dateRef, dateRef1, formRef, state, rules: rules2, onSubmit, reactive: vue.reactive, ref: vue.ref, get onShow() {
        return onShow;
      }, get moment() {
        return moment;
      }, get getTimestamp() {
        return getTimestamp;
      }, get getAddressByCoordinate() {
        return getAddressByCoordinate;
      }, get eventBus() {
        return eventBus;
      }, get AreaPicker() {
        return AreaPicker;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$B(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_input = resolveEasycom(vue.resolveDynamicComponent("up-input"), __easycom_0$4);
    const _component_up_form_item = resolveEasycom(vue.resolveDynamicComponent("up-form-item"), __easycom_1$5);
    const _component_up_datetime_picker = resolveEasycom(vue.resolveDynamicComponent("up-datetime-picker"), __easycom_3$1);
    const _component_up_icon = resolveEasycom(vue.resolveDynamicComponent("up-icon"), __easycom_1$b);
    const _component_up_textarea = resolveEasycom(vue.resolveDynamicComponent("up-textarea"), __easycom_2);
    const _component_up_form = resolveEasycom(vue.resolveDynamicComponent("up-form"), __easycom_4$2);
    const _component_up_button = resolveEasycom(vue.resolveDynamicComponent("up-button"), __easycom_5$1);
    return vue.openBlock(), vue.createElementBlock("view", { class: "p-[16px] bg-white" }, [
      vue.createVNode(_component_up_form, {
        model: $setup.form,
        rules: $setup.rules,
        ref: "formRef",
        labelPosition: "top",
        labelWidth: "200"
      }, {
        default: vue.withCtx(() => [
          vue.createVNode(_component_up_form_item, {
            label: "申请类型",
            prop: "applyTypeName",
            borderBottom: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode(_component_up_input, {
                modelValue: $setup.form.applyTypeName,
                "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.form.applyTypeName = $event),
                readonly: "",
                border: "bottom"
              }, null, 8, ["modelValue"])
            ]),
            _: 1
            /* STABLE */
          }),
          vue.createVNode(_component_up_form_item, {
            label: "开始时间",
            prop: "leaveStartTime1",
            borderBottom: "",
            required: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode(_component_up_datetime_picker, {
                hasInput: "",
                modelValue: $setup.form.leaveStartTime1,
                "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => $setup.form.leaveStartTime1 = $event),
                onClick: _cache[2] || (_cache[2] = ($event) => $setup.state.setDefault($setup.form.leaveStartTime1, 0)),
                ref: "dateRef",
                title: "开始时间",
                mode: "datetime",
                onConfirm: _cache[3] || (_cache[3] = ($event) => $setup.formRef.validateField("leaveStartTime1")),
                placeholder: "请选择开始时间"
              }, null, 8, ["modelValue"])
            ]),
            _: 1
            /* STABLE */
          }),
          vue.createVNode(_component_up_form_item, {
            label: "结束时间",
            prop: "leaveEndTime1",
            borderBottom: "",
            required: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode(_component_up_datetime_picker, {
                hasInput: "",
                modelValue: $setup.form.leaveEndTime1,
                "onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => $setup.form.leaveEndTime1 = $event),
                title: "结束时间",
                ref: "dateRef1",
                mode: "datetime",
                placeholder: "请选择结束时间",
                onConfirm: $setup.state.selectDate,
                onClick: _cache[5] || (_cache[5] = ($event) => $setup.state.setDefault($setup.form.leaveEndTime1, 1))
              }, null, 8, ["modelValue", "onConfirm"])
            ]),
            _: 1
            /* STABLE */
          }),
          vue.createVNode(_component_up_form_item, {
            label: "目的地",
            prop: "area",
            borderBottom: "",
            required: ""
          }, {
            default: vue.withCtx(() => [
              vue.createElementVNode("view", { class: "flex-1" }, [
                vue.createElementVNode("view", { class: "flex" }, [
                  vue.createVNode($setup["AreaPicker"], {
                    value: $setup.form.area,
                    "onUpdate:value": _cache[6] || (_cache[6] = ($event) => $setup.form.area = $event),
                    suffixIcon: "",
                    placeholder: "请选择目的地",
                    onOnSelect: _cache[7] || (_cache[7] = ($event) => $setup.formRef.validateField("area"))
                  }, null, 8, ["value"]),
                  vue.createVNode(_component_up_icon, {
                    name: "map-fill",
                    onClick: _cache[8] || (_cache[8] = ($event) => $setup.state.toMap())
                  })
                ]),
                vue.createVNode(_component_up_input, {
                  modelValue: $setup.form.address,
                  "onUpdate:modelValue": _cache[9] || (_cache[9] = ($event) => $setup.form.address = $event),
                  border: "bottom",
                  maxlength: "100",
                  placeholder: "请输入详细地址"
                }, null, 8, ["modelValue"])
              ])
            ]),
            _: 1
            /* STABLE */
          }),
          vue.createVNode(_component_up_form_item, {
            label: "请假事由",
            prop: "leaveReason",
            borderBottom: "",
            required: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode(_component_up_textarea, {
                modelValue: $setup.form.leaveReason,
                "onUpdate:modelValue": _cache[10] || (_cache[10] = ($event) => $setup.form.leaveReason = $event),
                placeholder: "请输入请假事由",
                count: "",
                maxlength: "200"
              }, null, 8, ["modelValue"])
            ]),
            _: 1
            /* STABLE */
          }),
          vue.createVNode(_component_up_form_item, {
            label: "审批人",
            prop: "auditId",
            borderBottom: "",
            required: ""
          }, {
            default: vue.withCtx(() => [
              vue.createElementVNode(
                "view",
                { class: "my-[10px]" },
                vue.toDisplayString($setup.form.auditName + " (民警)"),
                1
                /* TEXT */
              )
            ]),
            _: 1
            /* STABLE */
          })
        ]),
        _: 1
        /* STABLE */
      }, 8, ["model", "rules"]),
      vue.createElementVNode("view", { class: "mt-[60px] w-full" }, [
        vue.createVNode(_component_up_button, {
          type: "primary",
          text: "发起申请",
          shape: "square",
          onClick: $setup.onSubmit
        })
      ])
    ]);
  }
  const PagesLeaveApply = /* @__PURE__ */ _export_sfc(_sfc_main$C, [["render", _sfc_render$B], ["__scopeId", "data-v-2d3d0cab"], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/leave/apply.vue"]]);
  const _sfc_main$B = {
    __name: "detail",
    setup(__props, { expose: __expose }) {
      __expose();
      const userStore = useUserStore();
      const detailInfo = vue.ref({});
      const state = vue.reactive({
        type: 0,
        leaveAuditRecordId: "",
        auditOpinion: "",
        appTypeObj: {
          0: "离开限制区域"
        },
        statusImgObj: {
          "0": "../../static/image/pending.png",
          "1": "../../static/image/agreed.png",
          "2": "../../static/image/refused.png"
        },
        toArchives() {
          uni.navigateTo({
            url: "/pages/control/archives"
          });
        },
        toMap() {
          uni.navigateTo({
            url: "/pages/map/index"
          });
        }
      });
      const onSubmit = async (auditResult) => {
        const {
          retCode,
          retMessage
        } = await uni.Request.leaveAuditAppraise({
          leaveAuditRecordId: state.leaveAuditRecordId,
          auditResult,
          auditOpinion: state.auditOpinion
        });
        if (retCode == "000") {
          uni.showToast({
            icon: "none",
            title: retMessage
          });
          uni.redirectTo({
            url: "/pages/leave/list"
          });
        }
      };
      onLoad(async (e) => {
        state.leaveAuditRecordId = e.id;
        if (e.type) {
          state.type = e.type;
          uni.setNavigationBarTitle({
            title: "审批"
          });
        }
        let api = {
          "3": uni.Request.leaveAuditDetail,
          "5": uni.Request.leaveDetail
        };
        const {
          retCode,
          result
        } = await api[userStore.userInfo.type]({
          leaveAuditRecordId: e.id
        });
        if (retCode == "000")
          detailInfo.value = result;
      });
      const __returned__ = { userStore, detailInfo, state, onSubmit, reactive: vue.reactive, ref: vue.ref, get useUserStore() {
        return useUserStore;
      }, get onLoad() {
        return onLoad;
      }, get Description() {
        return Description;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$A(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    const _component_up_textarea = resolveEasycom(vue.resolveDynamicComponent("up-textarea"), __easycom_2);
    const _component_up_button = resolveEasycom(vue.resolveDynamicComponent("up-button"), __easycom_5$1);
    return vue.openBlock(), vue.createElementBlock("view", { class: "p-[16px] bg-white" }, [
      !$setup.state.type ? (vue.openBlock(), vue.createBlock(_component_u_icon, {
        key: 0,
        name: $setup.state.statusImgObj[$setup.detailInfo.auditStatus],
        class: "absolute right-[20px] top-[20px]",
        size: "60"
      }, null, 8, ["name"])) : vue.createCommentVNode("v-if", true),
      vue.createVNode($setup["Description"], { label: "申请人" }, {
        value: vue.withCtx(() => [
          vue.createElementVNode("view", { class: "flex justify-between" }, [
            vue.createElementVNode(
              "view",
              { class: "" },
              vue.toDisplayString($setup.detailInfo.applyName),
              1
              /* TEXT */
            ),
            $setup.state.type ? (vue.openBlock(), vue.createElementBlock("view", {
              key: 0,
              class: "text-[#0055ff] font-normal",
              onClick: _cache[0] || (_cache[0] = (...args) => $setup.state.toArchives && $setup.state.toArchives(...args))
            }, " 查看 ")) : vue.createCommentVNode("v-if", true)
          ])
        ]),
        _: 1
        /* STABLE */
      }),
      vue.createVNode($setup["Description"], {
        label: "申请类型",
        value: $setup.state.appTypeObj[$setup.detailInfo.applyType]
      }, null, 8, ["value"]),
      vue.createVNode($setup["Description"], {
        label: "开始时间",
        value: $setup.detailInfo.leaveStartTime
      }, null, 8, ["value"]),
      vue.createVNode($setup["Description"], {
        label: "结束时间",
        value: $setup.detailInfo.leaveEndTime
      }, null, 8, ["value"]),
      vue.createVNode($setup["Description"], { label: "目的地" }, {
        value: vue.withCtx(() => [
          vue.createElementVNode("view", { class: "flex justify-between" }, [
            vue.createElementVNode(
              "view",
              { class: "" },
              vue.toDisplayString($setup.detailInfo.address),
              1
              /* TEXT */
            ),
            vue.createElementVNode("view", { class: "text-[#0055ff] font-normal" }, [
              vue.createVNode(_component_u_icon, {
                name: "../../static/icon/guide.png",
                size: "24",
                onClick: $setup.state.toMap
              }, null, 8, ["onClick"])
            ])
          ])
        ]),
        _: 1
        /* STABLE */
      }),
      vue.createVNode($setup["Description"], {
        label: "请假事由",
        value: $setup.detailInfo.leaveReason
      }, null, 8, ["value"]),
      vue.createVNode($setup["Description"], {
        label: "审批人",
        value: $setup.detailInfo.auditName + ($setup.detailInfo.job ? " (检察官)" : " (民警)")
      }, null, 8, ["value"]),
      !$setup.state.type && $setup.detailInfo.auditStatus != 0 ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 1 },
        [
          vue.createVNode($setup["Description"], {
            label: "审批时间",
            value: $setup.detailInfo.auditTime
          }, null, 8, ["value"]),
          vue.createVNode($setup["Description"], {
            label: "审批结果",
            value: $setup.detailInfo.auditResult == 1 ? "同意" : "拒绝"
          }, null, 8, ["value"]),
          vue.createVNode($setup["Description"], {
            label: "审批意见",
            value: $setup.detailInfo.auditOpinion
          }, null, 8, ["value"])
        ],
        64
        /* STABLE_FRAGMENT */
      )) : vue.createCommentVNode("v-if", true),
      $setup.state.type ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 2 },
        [
          vue.createVNode($setup["Description"], {
            label: "审批意见",
            bold: ""
          }, {
            value: vue.withCtx(() => [
              vue.createElementVNode("view", { class: "font-normal" }, [
                vue.createVNode(_component_up_textarea, {
                  modelValue: $setup.state.auditOpinion,
                  "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => $setup.state.auditOpinion = $event),
                  placeholder: "请输入审批意见",
                  count: "",
                  maxlength: "200"
                }, null, 8, ["modelValue"])
              ])
            ]),
            _: 1
            /* STABLE */
          }),
          vue.createElementVNode("view", { class: "flex justify-between mt-[40px] gap-10" }, [
            vue.createVNode(_component_up_button, {
              text: "拒绝",
              shape: "circle",
              onClick: _cache[2] || (_cache[2] = ($event) => $setup.onSubmit(2))
            }),
            vue.createVNode(_component_up_button, {
              type: "primary",
              text: "同意",
              shape: "circle",
              onClick: _cache[3] || (_cache[3] = ($event) => $setup.onSubmit(1))
            })
          ])
        ],
        64
        /* STABLE_FRAGMENT */
      )) : vue.createCommentVNode("v-if", true)
    ]);
  }
  const PagesLeaveDetail = /* @__PURE__ */ _export_sfc(_sfc_main$B, [["render", _sfc_render$A], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/leave/detail.vue"]]);
  const _sfc_main$A = {
    __name: "index",
    setup(__props, { expose: __expose }) {
      __expose();
      const userStore = useUserStore();
      const state = vue.reactive({
        list: [],
        pageNum: 1,
        nickName: "",
        loadStatus: "loadmore",
        jobObj: {
          0: "民警",
          1: "检察官"
        },
        colorObj: {
          "0": "#ffaa00",
          "1": "#0055ff",
          "2": "#f00",
          "3": "#999"
        },
        bgcolorObj: {
          "0": "rgb(254,238,177)",
          "1": "rgb(217,234,250)",
          "2": "rgb(247,163,163)",
          "3": "rgb(204, 204, 204)"
        },
        statusObj: {
          "0": "待处理",
          "1": "已接受",
          "2": "已拒绝",
          "3": "未响应"
        },
        scoreText(item) {
          if (item.score)
            return (item.score > 0 ? "+" : "") + item.score + "分";
          else
            return false;
        },
        scoreColor(item) {
          if (!item.score)
            return "#ffaa00";
          else if (item.score > 0)
            return "#0055ff";
          else
            return "#f00";
        }
      });
      const toDetail = (id) => {
        uni.navigateTo({
          url: "/pages/call/detail?id=" + id
        });
      };
      const getList = async () => {
        state.loadStatus = "loading";
        let api = {
          "3": uni.Request.listCallRecordPage,
          "5": uni.Request.callListPage
        };
        const {
          retCode,
          result
        } = await api[userStore.userInfo.type]({
          pageSize: "6",
          pageNumber: state.pageNum,
          nickName: state.nickName
        });
        if (retCode == "000") {
          state.loadStatus = "loadmore";
          if (result && result.records.length) {
            state.list.push(...result.records);
          } else {
            state.loadStatus = "nomore";
          }
        }
      };
      const scrolltolower = () => {
        if (state.loadStatus !== "loadmore")
          return;
        state.pageNum += 1;
        getList();
      };
      const onSearch = () => {
        state.list = [];
        state.pageNum = 1;
        getList();
      };
      const toEvaluate = (item) => {
        if (!item.score)
          uni.navigateTo({
            url: "/pages/call/evaluate?id=" + item.callRecordId
          });
      };
      onShow(() => {
        state.list = [];
        state.pageNum = 1;
        getList();
        if (userStore.userInfo.type == "3")
          uni.setNavigationBarTitle({
            title: "传唤记录"
          });
      });
      const __returned__ = { userStore, state, toDetail, getList, scrolltolower, onSearch, toEvaluate, reactive: vue.reactive, ref: vue.ref, get onShow() {
        return onShow;
      }, get useUserStore() {
        return useUserStore;
      }, get Empty() {
        return Empty;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$z(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_search = resolveEasycom(vue.resolveDynamicComponent("up-search"), __easycom_0$2);
    const _component_up_loadmore = resolveEasycom(vue.resolveDynamicComponent("up-loadmore"), __easycom_1$4);
    return vue.openBlock(), vue.createElementBlock("view", { class: "overflow-hidden" }, [
      $setup.userStore.userInfo.type == "3" ? (vue.openBlock(), vue.createBlock(_component_up_search, {
        key: 0,
        placeholder: "取保候审人姓名",
        modelValue: $setup.state.nickName,
        "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.state.nickName = $event),
        showAction: false,
        class: "pt-[10px] px-[10px]",
        onSearch: $setup.onSearch
      }, null, 8, ["modelValue"])) : vue.createCommentVNode("v-if", true),
      $setup.state.list.length ? (vue.openBlock(), vue.createElementBlock(
        "scroll-view",
        {
          key: 1,
          class: "h-[90vh]",
          "scroll-y": "",
          onScrolltolower: $setup.scrolltolower
        },
        [
          (vue.openBlock(true), vue.createElementBlock(
            vue.Fragment,
            null,
            vue.renderList($setup.state.list, (item) => {
              return vue.openBlock(), vue.createElementBlock("view", {
                class: "relative text-[#666] bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px] flex items-center",
                key: item,
                onClick: ($event) => $setup.toDetail(item.callRecordId)
              }, [
                vue.createElementVNode(
                  "view",
                  {
                    class: "absolute right-0 top-0 px-[10px] py-[4px] rounded-[4px]",
                    style: vue.normalizeStyle({ color: $setup.state.colorObj[item.callStatus], background: $setup.state.bgcolorObj[item.callStatus] })
                  },
                  vue.toDisplayString($setup.state.statusObj[item.callStatus]),
                  5
                  /* TEXT, STYLE */
                ),
                vue.createElementVNode("image", {
                  src: _imports_0,
                  mode: "",
                  class: "w-[72px] h-[72px] rounded-[4px] mr-[10px]"
                }),
                vue.createElementVNode("view", { class: "flex-1" }, [
                  $setup.userStore.userInfo.type == "5" ? (vue.openBlock(), vue.createElementBlock("view", { key: 0 }, [
                    vue.createElementVNode(
                      "text",
                      { class: "font-bold text-[18px] text-[#333]" },
                      vue.toDisplayString(item.callName),
                      1
                      /* TEXT */
                    ),
                    vue.createElementVNode(
                      "text",
                      null,
                      " (" + vue.toDisplayString(item.job ? "检察官" : "民警") + ")",
                      1
                      /* TEXT */
                    )
                  ])) : vue.createCommentVNode("v-if", true),
                  $setup.userStore.userInfo.type == "3" ? (vue.openBlock(), vue.createElementBlock(
                    vue.Fragment,
                    { key: 1 },
                    [
                      vue.createElementVNode(
                        "view",
                        { class: "font-bold text-[18px] text-[#333]" },
                        " 传唤 " + vue.toDisplayString(item.nickName),
                        1
                        /* TEXT */
                      ),
                      vue.createElementVNode(
                        "view",
                        { class: "my-[10px]" },
                        vue.toDisplayString(item.createTime),
                        1
                        /* TEXT */
                      ),
                      vue.createElementVNode(
                        "view",
                        { class: "my-[10px]" },
                        " 发起人：" + vue.toDisplayString(item.callName),
                        1
                        /* TEXT */
                      )
                    ],
                    64
                    /* STABLE_FRAGMENT */
                  )) : vue.createCommentVNode("v-if", true),
                  vue.createElementVNode(
                    "view",
                    { class: "my-[10px]" },
                    " 传唤时间：" + vue.toDisplayString(item.callTime),
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode(
                    "view",
                    { class: "my-[10px]" },
                    " 传唤地点：" + vue.toDisplayString(item.address),
                    1
                    /* TEXT */
                  ),
                  $setup.userStore.userInfo.type == "3" && item.callStatus != "2" ? (vue.openBlock(), vue.createElementBlock("view", {
                    key: 2,
                    class: "text-right",
                    style: vue.normalizeStyle({ color: $setup.state.scoreColor(item) }),
                    onClick: vue.withModifiers(($event) => $setup.toEvaluate(item), ["stop"])
                  }, vue.toDisplayString($setup.state.scoreText(item) || "未评价"), 13, ["onClick"])) : vue.createCommentVNode("v-if", true)
                ])
              ], 8, ["onClick"]);
            }),
            128
            /* KEYED_FRAGMENT */
          )),
          vue.createVNode(_component_up_loadmore, {
            status: $setup.state.loadStatus
          }, null, 8, ["status"])
        ],
        32
        /* NEED_HYDRATION */
      )) : (vue.openBlock(), vue.createBlock($setup["Empty"], {
        key: 2,
        text: "暂无传唤记录"
      }))
    ]);
  }
  const PagesCallIndex = /* @__PURE__ */ _export_sfc(_sfc_main$A, [["render", _sfc_render$z], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/call/index.vue"]]);
  const _sfc_main$z = {
    __name: "index",
    setup(__props, { expose: __expose }) {
      __expose();
      const userStore = useUserStore();
      const keyword = vue.ref("");
      const toDetail = (item) => {
        if (item.responseStatus != "0")
          uni.navigateTo({
            url: "/pages/check/detail?id=" + item.spotCheckRecordId
          });
        else {
          uni.navigateTo({
            url: "/pages/map/index?type=1&id=" + item.spotCheckRecordId
          });
        }
      };
      const state = vue.reactive({
        list: [],
        pageNum: 1,
        loadStatus: "loadmore",
        colorObj: {
          "0": "#ffaa00",
          "1": "#0055ff",
          "2": "#f00"
        },
        bcolorObj: {
          "0": "#f00",
          "1": "#0055ff",
          "2": "#f00",
          "3": "#ffaa00"
        },
        bgcolorObj: {
          "0": "rgb(254,238,177)",
          "1": "rgb(217,234,250)",
          "2": "rgb(247,163,163)"
        },
        statusObj: {
          "0": "待处理",
          "1": "已处理",
          "2": "已超时"
        },
        scoreObj: {
          0: "异常",
          1: "正常",
          2: "超时",
          3: "未评价"
        },
        handleText(item) {
          if (item.spotCheckResult == "1")
            return `${state.scoreObj[item.spotCheckResult]}+${item.score}分`;
          else if (item.spotCheckResult == "3")
            return state.scoreObj[item.spotCheckResult];
          else
            return `${state.scoreObj[item.spotCheckResult]}${item.score}分`;
        },
        handleTime(item) {
          let checkTime = dayjs$1(item.spotCheckStartTime).add(30, "minute");
          return checkTime.diff(dayjs$1(), "minute") + "分后超时";
        }
      });
      const getList = async () => {
        state.loadStatus = "loading";
        let api = {
          "3": uni.Request.listSpotCheckRecordPage,
          "5": uni.Request.checkListPage
        };
        const {
          retCode,
          result
        } = await api[userStore.userInfo.type]({
          pageSize: "6",
          nickName: state.nickName,
          pageNumber: state.pageNum
        });
        if (retCode == "000") {
          formatAppLog("log", "at pages/check/index.vue:132", 11, result);
          state.loadStatus = "loadmore";
          if (result && result.records.length) {
            state.list.push(...result.records);
          } else {
            state.loadStatus = "nomore";
          }
          formatAppLog("log", "at pages/check/index.vue:139", state.list);
        }
      };
      const scrolltolower = () => {
        if (state.loadStatus !== "loadmore")
          return;
        state.pageNum += 1;
        getList();
      };
      const onSearch = () => {
        state.list = [];
        state.pageNum = 1;
        getList();
      };
      onShow(() => {
        state.list = [];
        state.pageNum = 1;
        getList();
        if (userStore.userInfo.type == "3")
          uni.setNavigationBarTitle({
            title: "抽查记录"
          });
      });
      const __returned__ = { userStore, keyword, toDetail, state, getList, scrolltolower, onSearch, reactive: vue.reactive, ref: vue.ref, get onShow() {
        return onShow;
      }, get useUserStore() {
        return useUserStore;
      }, get dayjs() {
        return dayjs$1;
      }, get Empty() {
        return Empty;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$y(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_search = resolveEasycom(vue.resolveDynamicComponent("up-search"), __easycom_0$2);
    const _component_up_loadmore = resolveEasycom(vue.resolveDynamicComponent("up-loadmore"), __easycom_1$4);
    return vue.openBlock(), vue.createElementBlock("view", { class: "" }, [
      $setup.userStore.userInfo.type == "3" ? (vue.openBlock(), vue.createBlock(_component_up_search, {
        key: 0,
        placeholder: "取保候审人姓名",
        modelValue: $setup.state.nickName,
        "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.state.nickName = $event),
        showAction: false,
        class: "pt-[10px] px-[10px]",
        onSearch: _cache[1] || (_cache[1] = ($event) => $setup.onSearch())
      }, null, 8, ["modelValue"])) : vue.createCommentVNode("v-if", true),
      $setup.state.list.length ? (vue.openBlock(), vue.createElementBlock(
        "scroll-view",
        {
          key: 1,
          class: "h-[90vh]",
          "scroll-y": "",
          onScrolltolower: $setup.scrolltolower
        },
        [
          (vue.openBlock(true), vue.createElementBlock(
            vue.Fragment,
            null,
            vue.renderList($setup.state.list, (item) => {
              return vue.openBlock(), vue.createElementBlock("view", {
                class: "relative text-[#666] bg-white rounded-[4px] border border-[#ccc] border-solid m-[16px] p-[16px] flex items-center",
                key: item,
                onClick: ($event) => $setup.toDetail(item)
              }, [
                $setup.userStore.userInfo.type == "5" ? (vue.openBlock(), vue.createElementBlock(
                  "view",
                  {
                    key: 0,
                    class: "absolute right-0 top-0 px-[10px] py-[4px] rounded-[4px]",
                    style: vue.normalizeStyle({ color: $setup.state.colorObj[item.responseStatus], background: $setup.state.bgcolorObj[item.responseStatus] })
                  },
                  vue.toDisplayString($setup.state.statusObj[item.responseStatus]),
                  5
                  /* TEXT, STYLE */
                )) : vue.createCommentVNode("v-if", true),
                vue.createElementVNode("image", {
                  src: _imports_0,
                  mode: "",
                  class: "w-[72px] h-[72px] rounded-[4px] mr-[10px]"
                }),
                vue.createElementVNode("view", { class: "flex-1" }, [
                  !item.spotCheckType && $setup.userStore.userInfo.type == "5" ? (vue.openBlock(), vue.createElementBlock("view", {
                    key: 0,
                    class: "font-bold text-[18px] text-[#333]"
                  }, " 系统随机抽查 ")) : (vue.openBlock(), vue.createElementBlock("view", { key: 1 }, [
                    vue.createElementVNode(
                      "text",
                      { class: "font-bold text-[18px] text-[#333]" },
                      vue.toDisplayString(item.spotCheckName || item.nickName),
                      1
                      /* TEXT */
                    ),
                    $setup.userStore.userInfo.type == "5" ? (vue.openBlock(), vue.createElementBlock(
                      "text",
                      { key: 0 },
                      " (" + vue.toDisplayString(item.job ? "检察官" : "民警") + ")",
                      1
                      /* TEXT */
                    )) : (vue.openBlock(), vue.createElementBlock(
                      "text",
                      { key: 1 },
                      " (" + vue.toDisplayString(item.accusationTypeStr) + ")",
                      1
                      /* TEXT */
                    ))
                  ])),
                  vue.createElementVNode(
                    "view",
                    { class: "my-[10px]" },
                    " 抽查时间：" + vue.toDisplayString(item.spotCheckStartTime),
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode("view", { class: "" }, [
                    item.responseStatus == "0" ? (vue.openBlock(), vue.createElementBlock("view", {
                      key: 0,
                      class: "text-right text-[#f00]"
                    }, [
                      vue.createElementVNode(
                        "text",
                        null,
                        vue.toDisplayString($setup.state.handleTime(item)),
                        1
                        /* TEXT */
                      )
                    ])) : (vue.openBlock(), vue.createElementBlock(
                      "view",
                      {
                        key: 1,
                        class: "text-right",
                        style: vue.normalizeStyle({ color: $setup.state.bcolorObj[item.spotCheckResult] })
                      },
                      vue.toDisplayString($setup.state.handleText(item)),
                      5
                      /* TEXT, STYLE */
                    ))
                  ])
                ])
              ], 8, ["onClick"]);
            }),
            128
            /* KEYED_FRAGMENT */
          )),
          vue.createVNode(_component_up_loadmore, {
            status: $setup.state.loadStatus
          }, null, 8, ["status"])
        ],
        32
        /* NEED_HYDRATION */
      )) : (vue.openBlock(), vue.createBlock($setup["Empty"], {
        key: 2,
        text: "暂无抽查记录"
      }))
    ]);
  }
  const PagesCheckIndex = /* @__PURE__ */ _export_sfc(_sfc_main$z, [["render", _sfc_render$y], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/check/index.vue"]]);
  const _sfc_main$y = {
    __name: "detail",
    setup(__props, { expose: __expose }) {
      __expose();
      const userStore = useUserStore();
      const detailInfo = vue.ref({
        fileList: [{
          url: "https://img-s-msn-com.akamaized.net/tenant/amp/entityid/AAOEcdM.img"
        }, {
          url: "https://img-s-msn-com.akamaized.net/tenant/amp/entityid/AAOEcdM.img"
        }]
      });
      const state = vue.reactive({
        statusImgObj: {
          "0": "../../static/image/processed.png",
          "1": "../../static/image/timeOut.png"
        },
        spotCheckResultObj: {
          0: "异常",
          1: "正常",
          2: "超时"
        },
        handleText() {
          if (detailInfo.value.spotCheckResult == "1")
            return `+${detailInfo.value.score}分`;
          else
            return `${detailInfo.value.score}分`;
        },
        toMap() {
          uni.navigateTo({
            url: "/pages/map/index"
          });
        }
      });
      onLoad(async (e) => {
        let api = {
          "3": uni.Request.spotCheckRecordDetail,
          "5": uni.Request.checkDetail
        };
        const {
          retCode,
          result
        } = await api[userStore.userInfo.type]({
          spotCheckRecordId: e.id
        });
        if (retCode == "000")
          detailInfo.value = result;
      });
      const __returned__ = { userStore, detailInfo, state, get Description() {
        return Description;
      }, reactive: vue.reactive, ref: vue.ref, get onLoad() {
        return onLoad;
      }, get useUserStore() {
        return useUserStore;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$x(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    return vue.openBlock(), vue.createElementBlock("view", { class: "p-[16px] bg-white relative" }, [
      vue.createVNode(_component_u_icon, {
        name: $setup.state.statusImgObj["0"],
        class: "absolute right-[20px] top-[20px]",
        size: "60"
      }, null, 8, ["name"]),
      vue.createVNode($setup["Description"], {
        label: "抽查对象",
        value: $setup.detailInfo.nickName
      }, null, 8, ["value"]),
      vue.createVNode($setup["Description"], {
        label: "抽查时间",
        value: $setup.detailInfo.spotCheckStartTime
      }, null, 8, ["value"]),
      $setup.detailInfo.spotCheckResult != 2 ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 0 },
        [
          vue.createVNode($setup["Description"], {
            label: "回复时间",
            value: $setup.detailInfo.answerTime
          }, null, 8, ["value"]),
          vue.createVNode($setup["Description"], { label: "位置地点" }, {
            value: vue.withCtx(() => [
              vue.createElementVNode("view", { class: "flex justify-between" }, [
                vue.createElementVNode(
                  "view",
                  { class: "" },
                  vue.toDisplayString($setup.detailInfo.address),
                  1
                  /* TEXT */
                ),
                vue.createElementVNode("view", { class: "text-[#0055ff] font-normal" }, [
                  vue.createVNode(_component_u_icon, {
                    name: "../../static/icon/guide.png",
                    size: "24",
                    onClick: $setup.state.toMap
                  }, null, 8, ["onClick"])
                ])
              ])
            ]),
            _: 1
            /* STABLE */
          })
        ],
        64
        /* STABLE_FRAGMENT */
      )) : vue.createCommentVNode("v-if", true),
      vue.createVNode($setup["Description"], {
        label: "抽查人",
        value: `${$setup.detailInfo.spotCheckName} (${$setup.detailInfo.job ? "检察官" : "民警"})`
      }, null, 8, ["value"]),
      [0, 1].includes($setup.detailInfo.spotCheckResult) ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 1 },
        [
          vue.createVNode($setup["Description"], {
            label: "评价时间",
            value: $setup.detailInfo.spotCheckEndTime
          }, null, 8, ["value"]),
          vue.createVNode($setup["Description"], {
            label: "抽查结果",
            value: $setup.state.spotCheckResultObj[$setup.detailInfo.spotCheckResult]
          }, null, 8, ["value"]),
          vue.createVNode($setup["Description"], {
            label: "加/扣分",
            value: $setup.state.handleText()
          }, null, 8, ["value"]),
          vue.createVNode($setup["Description"], {
            label: "结果说明",
            value: $setup.detailInfo.description
          }, null, 8, ["value"])
        ],
        64
        /* STABLE_FRAGMENT */
      )) : vue.createCommentVNode("v-if", true)
    ]);
  }
  const PagesCheckDetail = /* @__PURE__ */ _export_sfc(_sfc_main$y, [["render", _sfc_render$x], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/check/detail.vue"]]);
  const props$2 = defineMixin({
    props: {
      // radio的名称
      name: {
        type: [String, Number, Boolean],
        default: () => props$C.radio.name
      },
      // 形状，square为方形，circle为圆型
      shape: {
        type: String,
        default: () => props$C.radio.shape
      },
      // 是否禁用
      disabled: {
        type: [String, Boolean],
        default: () => props$C.radio.disabled
      },
      // 是否禁止点击提示语选中单选框
      labelDisabled: {
        type: [String, Boolean],
        default: () => props$C.radio.labelDisabled
      },
      // 选中状态下的颜色，如设置此值，将会覆盖parent的activeColor值
      activeColor: {
        type: String,
        default: () => props$C.radio.activeColor
      },
      // 未选中的颜色
      inactiveColor: {
        type: String,
        default: () => props$C.radio.inactiveColor
      },
      // 图标的大小，单位px
      iconSize: {
        type: [String, Number],
        default: () => props$C.radio.iconSize
      },
      // label的字体大小，px单位
      labelSize: {
        type: [String, Number],
        default: () => props$C.radio.labelSize
      },
      // label提示文字，因为nvue下，直接slot进来的文字，由于特殊的结构，无法修改样式
      label: {
        type: [String, Number],
        default: () => props$C.radio.label
      },
      // 整体的大小
      size: {
        type: [String, Number],
        default: () => props$C.radio.size
      },
      // 图标颜色
      color: {
        type: String,
        default: () => props$C.radio.color
      },
      // label的颜色
      labelColor: {
        type: String,
        default: () => props$C.radio.labelColor
      },
      // 图标颜色
      iconColor: {
        type: String,
        default: () => props$C.radio.iconColor
      }
    }
  });
  const _sfc_main$x = {
    name: "u-radio",
    mixins: [mpMixin, mixin, props$2],
    data() {
      return {
        checked: false,
        // 当你看到这段代码的时候，
        // 父组件的默认值，因为头条小程序不支持在computed中使用this.parent.shape的形式
        // 故只能使用如此方法
        parentData: {
          iconSize: 12,
          labelDisabled: null,
          disabled: null,
          shape: null,
          activeColor: null,
          inactiveColor: null,
          size: 18,
          value: null,
          modelValue: null,
          iconColor: null,
          placement: "row",
          borderBottom: false,
          iconPlacement: "left"
        }
      };
    },
    computed: {
      // 是否禁用，如果父组件u-raios-group禁用的话，将会忽略子组件的配置
      elDisabled() {
        return this.disabled !== "" ? this.disabled : this.parentData.disabled !== null ? this.parentData.disabled : false;
      },
      // 是否禁用label点击
      elLabelDisabled() {
        return this.labelDisabled !== "" ? this.labelDisabled : this.parentData.labelDisabled !== null ? this.parentData.labelDisabled : false;
      },
      // 组件尺寸，对应size的值，默认值为21px
      elSize() {
        return this.size ? this.size : this.parentData.size ? this.parentData.size : 21;
      },
      // 组件的勾选图标的尺寸，默认12px
      elIconSize() {
        return this.iconSize ? this.iconSize : this.parentData.iconSize ? this.parentData.iconSize : 12;
      },
      // 组件选中激活时的颜色
      elActiveColor() {
        return this.activeColor ? this.activeColor : this.parentData.activeColor ? this.parentData.activeColor : "#2979ff";
      },
      // 组件选未中激活时的颜色
      elInactiveColor() {
        return this.inactiveColor ? this.inactiveColor : this.parentData.inactiveColor ? this.parentData.inactiveColor : "#c8c9cc";
      },
      // label的颜色
      elLabelColor() {
        return this.labelColor ? this.labelColor : this.parentData.labelColor ? this.parentData.labelColor : "#606266";
      },
      // 组件的形状
      elShape() {
        return this.shape ? this.shape : this.parentData.shape ? this.parentData.shape : "circle";
      },
      // label大小
      elLabelSize() {
        return addUnit(this.labelSize ? this.labelSize : this.parentData.labelSize ? this.parentData.labelSize : "15");
      },
      elIconColor() {
        const iconColor = this.iconColor ? this.iconColor : this.parentData.iconColor ? this.parentData.iconColor : "#ffffff";
        if (this.elDisabled) {
          return this.checked ? this.elInactiveColor : "transparent";
        } else {
          return this.checked ? iconColor : "transparent";
        }
      },
      iconClasses() {
        let classes = [];
        classes.push("u-radio__icon-wrap--" + this.elShape);
        if (this.elDisabled) {
          classes.push("u-radio__icon-wrap--disabled");
        }
        if (this.checked && this.elDisabled) {
          classes.push("u-radio__icon-wrap--disabled--checked");
        }
        return classes;
      },
      iconWrapStyle() {
        const style = {};
        style.backgroundColor = this.checked && !this.elDisabled ? this.elActiveColor : "#ffffff";
        style.borderColor = this.checked && !this.elDisabled ? this.elActiveColor : this.elInactiveColor;
        style.width = addUnit(this.elSize);
        style.height = addUnit(this.elSize);
        if (this.parentData.iconPlacement === "right") {
          style.marginRight = 0;
        }
        return style;
      },
      radioStyle() {
        const style = {};
        if (this.parentData.borderBottom && this.parentData.placement === "row") {
          error("检测到您将borderBottom设置为true，需要同时将u-radio-group的placement设置为column才有效");
        }
        if (this.parentData.borderBottom && this.parentData.placement === "column") {
          style.paddingBottom = os() === "ios" ? "12px" : "8px";
        }
        return deepMerge$2(style, addStyle(this.customStyle));
      }
    },
    mounted() {
      this.init();
    },
    emits: ["change"],
    methods: {
      init() {
        this.updateParentData();
        if (!this.parent) {
          error("u-radio必须搭配u-radio-group组件使用");
        }
        this.checked = this.name === this.parentData.modelValue;
      },
      updateParentData() {
        this.getParentData("u-radio-group");
      },
      // 点击图标
      iconClickHandler(e) {
        this.preventEvent(e);
        if (!this.elDisabled) {
          this.setRadioCheckedStatus();
        }
      },
      // 横向两端排列时，点击组件即可触发选中事件
      wrapperClickHandler(e) {
        this.parentData.iconPlacement === "right" && this.iconClickHandler(e);
      },
      // 点击label
      labelClickHandler(e) {
        this.preventEvent(e);
        if (!this.elLabelDisabled && !this.elDisabled) {
          this.setRadioCheckedStatus();
        }
      },
      emitEvent() {
        if (!this.checked) {
          this.$emit("change", this.name);
          this.$nextTick(() => {
            formValidate(this, "change");
          });
        }
      },
      // 改变组件选中状态
      // 这里的改变的依据是，更改本组件的checked值为true，同时通过父组件遍历所有u-radio实例
      // 将本组件外的其他u-radio的checked都设置为false(都被取消选中状态)，因而只剩下一个为选中状态
      setRadioCheckedStatus() {
        this.emitEvent();
        this.checked = true;
        typeof this.parent.unCheckedOther === "function" && this.parent.unCheckedOther(this);
      }
    }
  };
  function _sfc_render$w(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    return vue.openBlock(), vue.createElementBlock(
      "view",
      {
        class: vue.normalizeClass(["u-radio cursor-pointer", [`u-radio-label--${$data.parentData.iconPlacement}`, $data.parentData.borderBottom && $data.parentData.placement === "column" && "u-border-bottom"]]),
        onClick: _cache[2] || (_cache[2] = vue.withModifiers((...args) => $options.wrapperClickHandler && $options.wrapperClickHandler(...args), ["stop"])),
        style: vue.normalizeStyle([$options.radioStyle])
      },
      [
        vue.createElementVNode(
          "view",
          {
            class: vue.normalizeClass(["u-radio__icon-wrap cursor-pointer", $options.iconClasses]),
            onClick: _cache[0] || (_cache[0] = vue.withModifiers((...args) => $options.iconClickHandler && $options.iconClickHandler(...args), ["stop"])),
            style: vue.normalizeStyle([$options.iconWrapStyle])
          },
          [
            vue.renderSlot(_ctx.$slots, "icon", {}, () => [
              vue.createVNode(_component_u_icon, {
                class: "u-radio__icon-wrap__icon",
                name: "checkbox-mark",
                size: $options.elIconSize,
                color: $options.elIconColor
              }, null, 8, ["size", "color"])
            ], true)
          ],
          6
          /* CLASS, STYLE */
        ),
        vue.createElementVNode(
          "text",
          {
            class: "u-radio__text",
            onClick: _cache[1] || (_cache[1] = vue.withModifiers((...args) => $options.labelClickHandler && $options.labelClickHandler(...args), ["stop"])),
            style: vue.normalizeStyle({
              color: $options.elDisabled ? $options.elInactiveColor : $options.elLabelColor,
              fontSize: $options.elLabelSize,
              lineHeight: $options.elLabelSize
            })
          },
          vue.toDisplayString(_ctx.label),
          5
          /* TEXT, STYLE */
        )
      ],
      6
      /* CLASS, STYLE */
    );
  }
  const __easycom_0$1 = /* @__PURE__ */ _export_sfc(_sfc_main$x, [["render", _sfc_render$w], ["__scopeId", "data-v-83036558"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-radio/u-radio.vue"]]);
  const props$1 = defineMixin({
    props: {
      // 绑定的值
      modelValue: {
        type: [String, Number, Boolean],
        default: () => props$C.radioGroup.value
      },
      // 是否禁用全部radio
      disabled: {
        type: Boolean,
        default: () => props$C.radioGroup.disabled
      },
      // 形状，circle-圆形，square-方形
      shape: {
        type: String,
        default: () => props$C.radioGroup.shape
      },
      // 选中状态下的颜色，如设置此值，将会覆盖parent的activeColor值
      activeColor: {
        type: String,
        default: () => props$C.radioGroup.activeColor
      },
      // 未选中的颜色
      inactiveColor: {
        type: String,
        default: () => props$C.radioGroup.inactiveColor
      },
      // 标识符
      name: {
        type: String,
        default: () => props$C.radioGroup.name
      },
      // 整个组件的尺寸，默认px
      size: {
        type: [String, Number],
        default: () => props$C.radioGroup.size
      },
      // 布局方式，row-横向，column-纵向
      placement: {
        type: String,
        default: () => props$C.radioGroup.placement
      },
      // label的文本
      label: {
        type: [String],
        default: () => props$C.radioGroup.label
      },
      // label的颜色 （默认 '#303133' ）
      labelColor: {
        type: [String],
        default: () => props$C.radioGroup.labelColor
      },
      // label的字体大小，px单位
      labelSize: {
        type: [String, Number],
        default: () => props$C.radioGroup.labelSize
      },
      // 是否禁止点击文本操作checkbox(默认 false )
      labelDisabled: {
        type: Boolean,
        default: () => props$C.radioGroup.labelDisabled
      },
      // 图标颜色
      iconColor: {
        type: String,
        default: () => props$C.radioGroup.iconColor
      },
      // 图标的大小，单位px
      iconSize: {
        type: [String, Number],
        default: () => props$C.radioGroup.iconSize
      },
      // 竖向配列时，是否显示下划线
      borderBottom: {
        type: Boolean,
        default: () => props$C.radioGroup.borderBottom
      },
      // 图标与文字的对齐方式
      iconPlacement: {
        type: String,
        default: () => props$C.radio.iconPlacement
      },
      // item 之间的间距
      gap: {
        type: [String, Number],
        default: () => props$C.radioGroup.gap
      }
    }
  });
  const _sfc_main$w = {
    name: "u-radio-group",
    mixins: [mpMixin, mixin, props$1],
    computed: {
      // 这里computed的变量，都是子组件u-radio需要用到的，由于头条小程序的兼容性差异，子组件无法实时监听父组件参数的变化
      // 所以需要手动通知子组件，这里返回一个parentData变量，供watch监听，在其中去通知每一个子组件重新从父组件(u-radio-group)
      // 拉取父组件新的变化后的参数
      parentData() {
        return [
          this.modelValue,
          this.disabled,
          this.inactiveColor,
          this.activeColor,
          this.size,
          this.labelDisabled,
          this.shape,
          this.iconSize,
          this.borderBottom,
          this.placement
        ];
      },
      bemClass() {
        return this.bem("radio-group", ["placement"]);
      },
      radioGroupStyle() {
        const style = {
          gap: addUnit(this.gap)
        };
        return deepMerge$2(style, addStyle(this.customStyle));
      }
    },
    watch: {
      // 当父组件需要子组件需要共享的参数发生了变化，手动通知子组件
      parentData() {
        if (this.children.length) {
          this.children.map((child) => {
            typeof child.init === "function" && child.init();
          });
        }
      }
    },
    data() {
      return {};
    },
    created() {
      this.children = [];
    },
    emits: ["update:modelValue", "change"],
    methods: {
      // 将其他的radio设置为未选中的状态
      unCheckedOther(childInstance) {
        this.children.map((child) => {
          if (childInstance !== child) {
            child.checked = false;
          }
        });
        const {
          name
        } = childInstance;
        this.$emit("update:modelValue", name);
        this.$emit("change", name);
      }
    }
  };
  function _sfc_render$v(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock(
      "view",
      {
        class: vue.normalizeClass(["u-radio-group", $options.bemClass]),
        style: vue.normalizeStyle($options.radioGroupStyle)
      },
      [
        vue.renderSlot(_ctx.$slots, "default", {}, void 0, true)
      ],
      6
      /* CLASS, STYLE */
    );
  }
  const __easycom_1$1 = /* @__PURE__ */ _export_sfc(_sfc_main$w, [["render", _sfc_render$v], ["__scopeId", "data-v-cbc8bf70"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-radio-group/u-radio-group.vue"]]);
  const _sfc_main$v = {
    __name: "finish",
    setup(__props, { expose: __expose }) {
      __expose();
      const detailInfo = vue.ref({});
      const form = vue.reactive({
        spotCheckRecordId: "",
        spotCheckResult: "1",
        description: ""
      });
      const onSubmit = async () => {
        const {
          retCode,
          result
        } = await uni.Request.endCheck(form);
        if (retCode == "000")
          uni.navigateBack({
            delta: 1
          });
      };
      onLoad(async (e) => {
        form.spotCheckRecordId = e.id;
        const {
          retCode,
          result
        } = await uni.Request.checkDetail({
          spotCheckRecordId: e.id
        });
        if (retCode == "000")
          detailInfo.value = result;
      });
      const __returned__ = { detailInfo, form, onSubmit, get Description() {
        return Description;
      }, reactive: vue.reactive, ref: vue.ref, get onLoad() {
        return onLoad;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$u(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    const _component_up_radio = resolveEasycom(vue.resolveDynamicComponent("up-radio"), __easycom_0$1);
    const _component_up_radio_group = resolveEasycom(vue.resolveDynamicComponent("up-radio-group"), __easycom_1$1);
    const _component_up_textarea = resolveEasycom(vue.resolveDynamicComponent("up-textarea"), __easycom_2);
    const _component_up_button = resolveEasycom(vue.resolveDynamicComponent("up-button"), __easycom_5$1);
    return vue.openBlock(), vue.createElementBlock("view", { class: "p-[16px] bg-white" }, [
      vue.createVNode($setup["Description"], {
        label: "抽查对象",
        value: $setup.detailInfo.nickName
      }, null, 8, ["value"]),
      vue.createVNode($setup["Description"], {
        label: "抽查时间",
        value: $setup.detailInfo.spotCheckStartTime
      }, null, 8, ["value"]),
      vue.createVNode($setup["Description"], {
        label: "回复时间",
        value: $setup.detailInfo.answerTime || "--"
      }, null, 8, ["value"]),
      vue.createVNode($setup["Description"], { label: "位置地点" }, {
        value: vue.withCtx(() => [
          vue.createElementVNode("view", { class: "flex justify-between" }, [
            vue.createElementVNode(
              "view",
              { class: "" },
              vue.toDisplayString($setup.detailInfo.address || "--"),
              1
              /* TEXT */
            ),
            vue.createElementVNode("view", { class: "text-[#0055ff] font-normal" }, [
              vue.createVNode(_component_u_icon, {
                name: "../../static/icon/guide.png",
                size: "24",
                onClick: _ctx.state.toMap
              }, null, 8, ["onClick"])
            ])
          ])
        ]),
        _: 1
        /* STABLE */
      }),
      vue.createVNode($setup["Description"], {
        label: "抽查结果",
        bold: ""
      }, {
        value: vue.withCtx(() => [
          vue.createElementVNode("view", { class: "font-normal" }, [
            vue.createVNode(_component_up_radio_group, {
              modelValue: $setup.form.spotCheckResult,
              "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.form.spotCheckResult = $event),
              placement: "row"
            }, {
              default: vue.withCtx(() => [
                vue.createVNode(_component_up_radio, {
                  label: "正常",
                  name: "1"
                }),
                vue.createVNode(_component_up_radio, {
                  label: "异常",
                  name: "0"
                })
              ]),
              _: 1
              /* STABLE */
            }, 8, ["modelValue"])
          ])
        ]),
        _: 1
        /* STABLE */
      }),
      vue.createVNode($setup["Description"], {
        label: "结果说明",
        bold: ""
      }, {
        value: vue.withCtx(() => [
          vue.createElementVNode("view", { class: "font-normal" }, [
            vue.createVNode(_component_up_textarea, {
              modelValue: $setup.form.description,
              "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => $setup.form.description = $event),
              placeholder: "请输入结果说明",
              count: "",
              maxlength: "200"
            }, null, 8, ["modelValue"])
          ])
        ]),
        _: 1
        /* STABLE */
      }),
      vue.createElementVNode("view", { class: "pt-[60px]" }, [
        vue.createVNode(_component_up_button, {
          type: "primary",
          text: "评价",
          shape: "square",
          onClick: $setup.onSubmit
        })
      ])
    ]);
  }
  const PagesCheckFinish = /* @__PURE__ */ _export_sfc(_sfc_main$v, [["render", _sfc_render$u], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/check/finish.vue"]]);
  const props = defineMixin({
    props: {
      // 是否开启顶部安全区适配
      safeAreaInsetTop: {
        type: Boolean,
        default: () => props$C.navbar.safeAreaInsetTop
      },
      // 固定在顶部时，是否生成一个等高元素，以防止塌陷
      placeholder: {
        type: Boolean,
        default: () => props$C.navbar.placeholder
      },
      // 是否固定在顶部
      fixed: {
        type: Boolean,
        default: () => props$C.navbar.fixed
      },
      // 是否显示下边框
      border: {
        type: Boolean,
        default: () => props$C.navbar.border
      },
      // 左边的图标
      leftIcon: {
        type: String,
        default: () => props$C.navbar.leftIcon
      },
      // 左边的提示文字
      leftText: {
        type: String,
        default: () => props$C.navbar.leftText
      },
      // 左右的提示文字
      rightText: {
        type: String,
        default: () => props$C.navbar.rightText
      },
      // 右边的图标
      rightIcon: {
        type: String,
        default: () => props$C.navbar.rightIcon
      },
      // 标题
      title: {
        type: [String, Number],
        default: () => props$C.navbar.title
      },
      // 标题颜色
      titleColor: {
        type: String,
        default: () => props$C.navbar.titleColor
      },
      // 背景颜色
      bgColor: {
        type: String,
        default: () => props$C.navbar.bgColor
      },
      // 标题的宽度
      titleWidth: {
        type: [String, Number],
        default: () => props$C.navbar.titleWidth
      },
      // 导航栏高度
      height: {
        type: [String, Number],
        default: () => props$C.navbar.height
      },
      // 左侧返回图标的大小
      leftIconSize: {
        type: [String, Number],
        default: () => props$C.navbar.leftIconSize
      },
      // 左侧返回图标的颜色
      leftIconColor: {
        type: String,
        default: () => props$C.navbar.leftIconColor
      },
      // 点击左侧区域(返回图标)，是否自动返回上一页
      autoBack: {
        type: Boolean,
        default: () => props$C.navbar.autoBack
      },
      // 标题的样式，对象或字符串
      titleStyle: {
        type: [String, Object],
        default: () => props$C.navbar.titleStyle
      }
    }
  });
  const _sfc_main$u = {
    name: "u-navbar",
    mixins: [mpMixin, mixin, props],
    data() {
      return {};
    },
    emits: ["leftClick", "rightClick"],
    methods: {
      addStyle,
      addUnit,
      sys,
      getPx,
      // 点击左侧区域
      leftClick() {
        this.$emit("leftClick");
        if (this.autoBack) {
          uni.navigateBack();
        }
      },
      // 点击右侧区域
      rightClick() {
        this.$emit("rightClick");
      }
    }
  };
  function _sfc_render$t(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_status_bar = resolveEasycom(vue.resolveDynamicComponent("u-status-bar"), __easycom_0$5);
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    return vue.openBlock(), vue.createElementBlock(
      "view",
      {
        class: vue.normalizeClass(["u-navbar", [_ctx.customClass]])
      },
      [
        _ctx.fixed && _ctx.placeholder ? (vue.openBlock(), vue.createElementBlock(
          "view",
          {
            key: 0,
            class: "u-navbar__placeholder",
            style: vue.normalizeStyle({
              height: $options.addUnit($options.getPx(_ctx.height) + $options.sys().statusBarHeight, "px")
            })
          },
          null,
          4
          /* STYLE */
        )) : vue.createCommentVNode("v-if", true),
        vue.createElementVNode(
          "view",
          {
            class: vue.normalizeClass([_ctx.fixed && "u-navbar--fixed"])
          },
          [
            _ctx.safeAreaInsetTop ? (vue.openBlock(), vue.createBlock(_component_u_status_bar, {
              key: 0,
              bgColor: _ctx.bgColor
            }, null, 8, ["bgColor"])) : vue.createCommentVNode("v-if", true),
            vue.createElementVNode(
              "view",
              {
                class: vue.normalizeClass(["u-navbar__content", [_ctx.border && "u-border-bottom"]]),
                style: vue.normalizeStyle({
                  height: $options.addUnit(_ctx.height),
                  backgroundColor: _ctx.bgColor
                })
              },
              [
                vue.createElementVNode("view", {
                  class: "u-navbar__content__left",
                  "hover-class": "u-navbar__content__left--hover",
                  "hover-start-time": "150",
                  onClick: _cache[0] || (_cache[0] = (...args) => $options.leftClick && $options.leftClick(...args))
                }, [
                  vue.renderSlot(_ctx.$slots, "left", {}, () => [
                    _ctx.leftIcon ? (vue.openBlock(), vue.createBlock(_component_u_icon, {
                      key: 0,
                      name: _ctx.leftIcon,
                      size: _ctx.leftIconSize,
                      color: _ctx.leftIconColor
                    }, null, 8, ["name", "size", "color"])) : vue.createCommentVNode("v-if", true),
                    _ctx.leftText ? (vue.openBlock(), vue.createElementBlock(
                      "text",
                      {
                        key: 1,
                        style: vue.normalizeStyle({
                          color: _ctx.leftIconColor
                        }),
                        class: "u-navbar__content__left__text"
                      },
                      vue.toDisplayString(_ctx.leftText),
                      5
                      /* TEXT, STYLE */
                    )) : vue.createCommentVNode("v-if", true)
                  ], true)
                ]),
                vue.renderSlot(_ctx.$slots, "center", {}, () => [
                  vue.createElementVNode(
                    "text",
                    {
                      class: "u-line-1 u-navbar__content__title",
                      style: vue.normalizeStyle([{
                        width: $options.addUnit(_ctx.titleWidth),
                        color: _ctx.titleColor
                      }, $options.addStyle(_ctx.titleStyle)])
                    },
                    vue.toDisplayString(_ctx.title),
                    5
                    /* TEXT, STYLE */
                  )
                ], true),
                _ctx.$slots.right || _ctx.rightIcon || _ctx.rightText ? (vue.openBlock(), vue.createElementBlock("view", {
                  key: 0,
                  class: "u-navbar__content__right",
                  onClick: _cache[1] || (_cache[1] = (...args) => $options.rightClick && $options.rightClick(...args))
                }, [
                  vue.renderSlot(_ctx.$slots, "right", {}, () => [
                    _ctx.rightIcon ? (vue.openBlock(), vue.createBlock(_component_u_icon, {
                      key: 0,
                      name: _ctx.rightIcon,
                      size: "20"
                    }, null, 8, ["name"])) : vue.createCommentVNode("v-if", true),
                    _ctx.rightText ? (vue.openBlock(), vue.createElementBlock(
                      "text",
                      {
                        key: 1,
                        class: "u-navbar__content__right__text"
                      },
                      vue.toDisplayString(_ctx.rightText),
                      1
                      /* TEXT */
                    )) : vue.createCommentVNode("v-if", true)
                  ], true)
                ])) : vue.createCommentVNode("v-if", true)
              ],
              6
              /* CLASS, STYLE */
            )
          ],
          2
          /* CLASS */
        )
      ],
      2
      /* CLASS */
    );
  }
  const __easycom_1 = /* @__PURE__ */ _export_sfc(_sfc_main$u, [["render", _sfc_render$t], ["__scopeId", "data-v-f631659b"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-navbar/u-navbar.vue"]]);
  const _sfc_main$t = {
    __name: "list",
    setup(__props, { expose: __expose }) {
      __expose();
      const state = vue.reactive({
        list: [],
        pageNum: 1,
        loadStatus: "loadmore",
        colorObj: {
          "0": "#ffaa00",
          "1": "#0055ff",
          "2": "#f00"
        },
        bgcolorObj: {
          "0": "rgb(254,238,177)",
          "1": "rgb(217,234,250)",
          "2": "rgb(247,163,163)"
        },
        statusObj: {
          "0": "待处理",
          "1": "已同意",
          "2": "已拒绝"
        }
      });
      const back = () => {
        uni.navigateBack({
          delta: 1
        });
      };
      const toRecord = () => {
        uni.navigateTo({
          url: "/pages/leave/index"
        });
      };
      const toDetail = (id) => {
        uni.navigateTo({
          url: "/pages/leave/detail?type=1&id=" + id
        });
      };
      const getList = async () => {
        state.loadStatus = "loading";
        const {
          retCode,
          result
        } = await uni.Request.leaveListPendingPage({
          pageSize: "6",
          pageNumber: state.pageNum
        });
        if (retCode == "000") {
          formatAppLog("log", "at pages/leave/list.vue:101", 11, result);
          state.loadStatus = "loadmore";
          if (result && result.records.length) {
            state.list.push(...result.records);
          } else {
            state.loadStatus = "nomore";
          }
          formatAppLog("log", "at pages/leave/list.vue:108", state.list);
        }
      };
      const scrolltolower = () => {
        if (state.loadStatus !== "loadmore")
          return;
        state.pageNum += 1;
        getList();
      };
      onLoad(() => {
        getList();
      });
      const __returned__ = { state, back, toRecord, toDetail, getList, scrolltolower, reactive: vue.reactive, ref: vue.ref, get onLoad() {
        return onLoad;
      }, get Empty() {
        return Empty;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$s(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_icon = resolveEasycom(vue.resolveDynamicComponent("up-icon"), __easycom_1$b);
    const _component_up_navbar = resolveEasycom(vue.resolveDynamicComponent("up-navbar"), __easycom_1);
    const _component_up_loadmore = resolveEasycom(vue.resolveDynamicComponent("up-loadmore"), __easycom_1$4);
    return vue.openBlock(), vue.createElementBlock("view", { class: "" }, [
      vue.createVNode(_component_up_navbar, {
        title: "待处理请假",
        placeholder: ""
      }, {
        left: vue.withCtx(() => [
          vue.createElementVNode("view", { class: "u-nav-slot flex" }, [
            vue.createVNode(_component_up_icon, {
              name: "arrow-left",
              size: "19",
              onClick: $setup.back
            })
          ])
        ]),
        right: vue.withCtx(() => [
          vue.createElementVNode("view", {
            class: "text-[#55aaff]",
            onClick: $setup.toRecord
          }, " 审批记录 ")
        ]),
        _: 1
        /* STABLE */
      }),
      $setup.state.list.length ? (vue.openBlock(), vue.createElementBlock(
        "scroll-view",
        {
          key: 0,
          class: "h-[90vh]",
          "scroll-y": "",
          onScrolltolower: $setup.scrolltolower
        },
        [
          vue.createElementVNode("view", null, [
            (vue.openBlock(true), vue.createElementBlock(
              vue.Fragment,
              null,
              vue.renderList($setup.state.list, (item) => {
                return vue.openBlock(), vue.createElementBlock("view", {
                  class: "relative text-[#666] bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px]",
                  key: item,
                  onClick: ($event) => $setup.toDetail(item.leaveAuditRecordId)
                }, [
                  vue.createElementVNode(
                    "view",
                    {
                      class: "absolute right-0 top-0 px-[10px] py-[4px] rounded-[4px]",
                      style: vue.normalizeStyle({ color: $setup.state.colorObj[item.auditStatus], background: $setup.state.bgcolorObj[item.auditStatus] })
                    },
                    vue.toDisplayString($setup.state.statusObj[item.auditStatus]),
                    5
                    /* TEXT, STYLE */
                  ),
                  vue.createElementVNode(
                    "view",
                    { class: "font-bold text-[18px] text-[#333]" },
                    vue.toDisplayString(item.applyName),
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode(
                    "view",
                    { class: "my-[10px]" },
                    vue.toDisplayString(item.applyTime),
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode(
                    "view",
                    { class: "my-[5px]" },
                    " 开始时间：" + vue.toDisplayString(item.leaveStartTime),
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode(
                    "view",
                    { class: "my-[5px]" },
                    " 结束时间：" + vue.toDisplayString(item.leaveEndTime),
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode(
                    "view",
                    { class: "my-[5px]" },
                    " 时长：" + vue.toDisplayString(item.duration) + "小时 ",
                    1
                    /* TEXT */
                  )
                ], 8, ["onClick"]);
              }),
              128
              /* KEYED_FRAGMENT */
            )),
            vue.createVNode(_component_up_loadmore, {
              status: $setup.state.loadStatus
            }, null, 8, ["status"])
          ])
        ],
        32
        /* NEED_HYDRATION */
      )) : (vue.openBlock(), vue.createBlock($setup["Empty"], {
        key: 1,
        text: "暂无请假记录"
      }))
    ]);
  }
  const PagesLeaveList = /* @__PURE__ */ _export_sfc(_sfc_main$t, [["render", _sfc_render$s], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/leave/list.vue"]]);
  const _sfc_main$s = {
    __name: "list",
    setup(__props, { expose: __expose }) {
      __expose();
      const navRef = vue.ref("");
      const toAdd = () => {
        uni.navigateTo({
          url: "/pages/call/add"
        });
      };
      const state = vue.reactive({
        list: [],
        pageNum: 1,
        loadStatus: "loadmore",
        colorObj: {
          "0": "#ffaa00",
          "1": "#0055ff",
          "2": "#f00"
        },
        bgcolorObj: {
          "0": "rgb(254,238,177)",
          "1": "rgb(217,234,250)",
          "2": "rgb(247,163,163)"
        },
        statusObj: {
          "0": "待处理",
          "1": "已接受",
          "2": "已拒绝"
        }
      });
      const back = () => {
        uni.navigateBack({
          delta: 1
        });
      };
      const getList = async () => {
        state.loadStatus = "loading";
        const {
          retCode,
          result
        } = await uni.Request.callListPendingPage({
          pageSize: "6",
          pageNumber: state.pageNum
        });
        if (retCode == "000") {
          state.loadStatus = "loadmore";
          if (result && result.records.length) {
            state.list.push(...result.records);
          } else {
            state.loadStatus = "nomore";
          }
        }
      };
      const scrolltolower = () => {
        if (state.loadStatus !== "loadmore")
          return;
        state.pageNum += 1;
        getList();
      };
      const toDetail = (id) => {
        uni.navigateTo({
          url: "/pages/call/detail?id=" + id
        });
      };
      const toRecord = () => {
        uni.navigateTo({
          url: "/pages/call/index"
        });
      };
      onReady(() => {
        getList();
      });
      const __returned__ = { navRef, toAdd, state, back, getList, scrolltolower, toDetail, toRecord, reactive: vue.reactive, ref: vue.ref, get onReady() {
        return onReady;
      }, get Empty() {
        return Empty;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$r(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_icon = resolveEasycom(vue.resolveDynamicComponent("up-icon"), __easycom_1$b);
    const _component_up_navbar = resolveEasycom(vue.resolveDynamicComponent("up-navbar"), __easycom_1);
    const _component_up_loadmore = resolveEasycom(vue.resolveDynamicComponent("up-loadmore"), __easycom_1$4);
    const _component_up_button = resolveEasycom(vue.resolveDynamicComponent("up-button"), __easycom_5$1);
    return vue.openBlock(), vue.createElementBlock("view", { class: "" }, [
      vue.createVNode(
        _component_up_navbar,
        {
          title: "我的传唤",
          ref: "navRef",
          placeholder: ""
        },
        {
          left: vue.withCtx(() => [
            vue.createElementVNode("view", { class: "u-nav-slot flex" }, [
              vue.createVNode(_component_up_icon, {
                name: "arrow-left",
                size: "19",
                onClick: $setup.back
              })
            ])
          ]),
          right: vue.withCtx(() => [
            vue.createElementVNode("view", {
              class: "text-[#55aaff]",
              onClick: $setup.toRecord
            }, " 传唤记录 ")
          ]),
          _: 1
          /* STABLE */
        },
        512
        /* NEED_PATCH */
      ),
      $setup.state.list.length ? (vue.openBlock(), vue.createElementBlock(
        "scroll-view",
        {
          key: 0,
          class: "h-[90vh]",
          "scroll-y": "",
          onScrolltolower: $setup.scrolltolower
        },
        [
          vue.createElementVNode("view", { class: "pb-[50px]" }, [
            (vue.openBlock(true), vue.createElementBlock(
              vue.Fragment,
              null,
              vue.renderList($setup.state.list, (item) => {
                return vue.openBlock(), vue.createElementBlock("view", {
                  class: "relative text-[#666] bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px] flex items-center",
                  key: item,
                  onClick: ($event) => $setup.toDetail(item.callRecordId)
                }, [
                  vue.createElementVNode(
                    "view",
                    {
                      class: "absolute right-0 top-0 px-[10px] py-[4px] rounded-[4px]",
                      style: vue.normalizeStyle({ color: $setup.state.colorObj[item.callStatus], background: $setup.state.bgcolorObj[item.callStatus] })
                    },
                    vue.toDisplayString($setup.state.statusObj[item.callStatus]),
                    5
                    /* TEXT, STYLE */
                  ),
                  vue.createElementVNode("view", { class: "" }, [
                    vue.createElementVNode(
                      "view",
                      { class: "font-bold text-[18px] text-[#333]" },
                      " 传唤 " + vue.toDisplayString(item.nickName),
                      1
                      /* TEXT */
                    ),
                    vue.createElementVNode(
                      "view",
                      { class: "my-[10px]" },
                      vue.toDisplayString(item.createTime),
                      1
                      /* TEXT */
                    ),
                    vue.createElementVNode(
                      "view",
                      { class: "my-[10px]" },
                      " 发起人：" + vue.toDisplayString(item.callName),
                      1
                      /* TEXT */
                    ),
                    vue.createElementVNode(
                      "view",
                      { class: "my-[10px]" },
                      " 传唤时间：" + vue.toDisplayString(item.callTime),
                      1
                      /* TEXT */
                    ),
                    vue.createElementVNode(
                      "view",
                      { class: "my-[10px]" },
                      " 传唤地点：" + vue.toDisplayString(item.address),
                      1
                      /* TEXT */
                    )
                  ])
                ], 8, ["onClick"]);
              }),
              128
              /* KEYED_FRAGMENT */
            )),
            vue.createVNode(_component_up_loadmore, {
              status: $setup.state.loadStatus
            }, null, 8, ["status"])
          ])
        ],
        32
        /* NEED_HYDRATION */
      )) : (vue.openBlock(), vue.createBlock($setup["Empty"], {
        key: 1,
        text: "暂无传唤记录"
      })),
      vue.createElementVNode("view", { class: "fixed bottom-0 w-full" }, [
        vue.createElementVNode("view", { class: "px-[20px]" }, [
          vue.createVNode(_component_up_button, {
            type: "primary",
            text: "发起传唤",
            shape: "square",
            onClick: $setup.toAdd
          })
        ])
      ])
    ]);
  }
  const PagesCallList = /* @__PURE__ */ _export_sfc(_sfc_main$s, [["render", _sfc_render$r], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/call/list.vue"]]);
  const _sfc_main$r = {
    __name: "Upload",
    props: {
      // 文件列表
      value: {
        type: Array,
        require: true
      },
      // 上传文件的类型，0：任意，1：图片
      type: {
        type: Number,
        default: 1
      },
      // 最多上传的文件数
      max: {
        type: Number,
        default: 1
      },
      //可接受文件类型 例 .png,.pdf,.jpg
      accessList: {
        type: String,
        default: ""
      },
      // 图片大小限制-单位KB
      limitSize: {
        type: Number,
        default: 1024 * 1024 * 10
      },
      // 禁用上传
      disabled: {
        type: Boolean,
        default: false
      },
      //是否可一次上传多项
      multiple: {
        type: Boolean,
        default: true
      },
      //不同功能最后一位不同
      pathType: {
        type: Number,
        default: 1
      }
    },
    emits: ["update:value"],
    setup(__props, { expose: __expose, emit: __emit }) {
      __expose();
      const props2 = __props;
      const emit = __emit;
      const fileList = vue.ref([]);
      const deletePic = (event) => {
        fileList.value.splice(event.index, 1);
        emit("update:value", fileList.value[0].url);
      };
      const overSize = () => {
        formatAppLog("log", "at components/Upload.vue:74", props2.limitSize);
        uni.showToast({
          icon: "none",
          title: "文件不可大于" + props2.limitSize / 1024 + "MB"
        });
      };
      const afterRead = async (event) => {
        let lists = [].concat(event.file);
        let fileListLen = fileList.value.length;
        lists.map((item) => {
          fileList.value.push({
            ...item,
            status: "uploading",
            message: "上传中"
          });
        });
        for (let i = 0; i < lists.length; i++) {
          const result = await uploadFilePromise(lists[i].url);
          formatAppLog("log", "at components/Upload.vue:94", [result], fileListLen);
          let item = fileList.value[fileListLen];
          fileList.value.splice(fileListLen, 1, {
            ...item,
            status: "success",
            message: "",
            url: result
          });
          emit("update:value", fileList.value.map((item2) => item2.url));
          fileListLen++;
        }
      };
      const chooseFile2 = () => {
        uni.chooseMessageFile({
          count: 1,
          extension: props2.accessList,
          success: function({
            tempFiles
          }) {
            formatAppLog("log", "at components/Upload.vue:113", props2.accessList);
            const size = tempFiles[0].size / 1024 / 1024;
            const extension = tempFiles[0].path.split(".").pop();
            const arr = props2.accessList;
            if (size > props2.limitSize) {
              uni.showToast({
                title: `文件大小不能超过${props2.limitSize}M`,
                icon: "none"
              });
            } else if (extension && !arr.includes(extension)) {
              uni.showToast({
                title: "文件格式仅支持" + props2.accessList.join(","),
                icon: "none"
              });
            } else {
              tempFiles.map((e) => {
                uploadFilePromise(e.path);
              });
            }
          }
        });
      };
      const uploadFilePromise = (url2) => {
        return new Promise((resolve, reject) => {
          uni.uploadFile({
            url: BASE_URL + "/sys/common/upload/" + props2.pathType,
            filePath: url2,
            name: "file",
            success: (res) => {
              setTimeout(() => {
                resolve(JSON.parse(res.data).result);
              }, 1e3);
            }
          });
        });
      };
      const __returned__ = { props: props2, emit, fileList, deletePic, overSize, afterRead, chooseFile: chooseFile2, uploadFilePromise, ref: vue.ref, get BASE_URL() {
        return BASE_URL;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$q(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    const _component_up_upload = resolveEasycom(vue.resolveDynamicComponent("up-upload"), __easycom_1$2);
    const _component_up_button = resolveEasycom(vue.resolveDynamicComponent("up-button"), __easycom_5$1);
    return vue.openBlock(), vue.createElementBlock("view", { class: "" }, [
      $props.type == 1 ? (vue.openBlock(), vue.createBlock(_component_up_upload, {
        key: 0,
        fileList: $setup.fileList,
        onAfterRead: $setup.afterRead,
        onOversize: $setup.overSize,
        onDelete: $setup.deletePic,
        maxSize: $props.limitSize,
        deletable: !$props.disabled,
        name: "1",
        multiple: $props.multiple,
        maxCount: $props.max
      }, {
        default: vue.withCtx(() => [
          !$props.disabled ? (vue.openBlock(), vue.createElementBlock("view", {
            key: 0,
            class: "bg-[#eee] h-[80px] w-[80px] icon flex justify-center items-center"
          }, [
            vue.createVNode(_component_u_icon, {
              name: "camera",
              size: "36"
            })
          ])) : vue.createCommentVNode("v-if", true)
        ]),
        _: 1
        /* STABLE */
      }, 8, ["fileList", "maxSize", "deletable", "multiple", "maxCount"])) : vue.createCommentVNode("v-if", true),
      $props.type == 0 && !$props.disabled ? (vue.openBlock(), vue.createBlock(_component_up_button, {
        key: 1,
        icon: "folder",
        text: "选择文件上传",
        type: "primary",
        size: "small",
        onClick: $setup.chooseFile
      })) : vue.createCommentVNode("v-if", true),
      $props.type == 0 && $props.disabled ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 2,
        class: ""
      }, " 文件 ")) : vue.createCommentVNode("v-if", true)
    ]);
  }
  const Upload = /* @__PURE__ */ _export_sfc(_sfc_main$r, [["render", _sfc_render$q], ["__scopeId", "data-v-3f0aa6f4"], ["__file", "C:/Users/25576/Desktop/code/ds-move/components/Upload.vue"]]);
  const _sfc_main$q = {
    __name: "add",
    setup(__props, { expose: __expose }) {
      __expose();
      const dateRef = vue.ref("");
      const formRef = vue.ref("");
      const state = vue.reactive({
        show: false,
        userList: [],
        setDefault(value2) {
          if (value2)
            return;
          dateRef.value.updateColumnValue(moment(void 0, 2));
          dateRef.value.innerValue = getTimestamp();
        },
        selectUser(item) {
          form.nickName = item.value[0].nickName;
          form.userId = item.value[0].id;
          formRef.value.validateField("nickName");
          state.show = false;
          formatAppLog("log", "at pages/call/add.vue:67", item);
        },
        selectDate() {
          formRef.value.validateField("callTime1");
          if (form.callTime1 < (/* @__PURE__ */ new Date()).getTime()) {
            setTimeout(() => {
              form.callTime1 = null;
            }, 100);
            uni.showToast({
              icon: "none",
              title: "传唤时间不能早于当前时间"
            });
          }
        },
        toMap() {
          uni.navigateTo({
            url: "/pages/map/search"
          });
        }
      });
      const form = vue.reactive({
        nickName: "",
        callTime1: null,
        callTime: null,
        address: "",
        positionX: "",
        positionY: "",
        callContent: "",
        filePathList: []
      });
      const rules2 = vue.ref({
        nickName: [{
          type: "string",
          required: true,
          message: "请选择取保候审人",
          trigger: ["blur", "change"]
        }],
        callTime1: [{
          type: "date",
          required: true,
          message: "请选择传唤时间",
          trigger: ["blur", "change"]
        }],
        address: [{
          type: "string",
          required: true,
          message: "请选择传唤地点",
          trigger: ["blur", "change"]
        }],
        callContent: [{
          type: "string",
          required: true,
          message: "请输入传唤内容",
          trigger: ["blur", "change"]
        }]
      });
      const onSubmit = async () => {
        const valid = await formRef.value.validate();
        if (valid) {
          form.callTime = moment(form.callTime1, 7);
          await uni.Request.createCall(form);
        }
      };
      onShow(() => {
        eventBus.on("selectArea", (res) => {
          form.address = res.province + res.city + res.district + res.name;
          let lon = res.location.split(",");
          form.positionX = lon[0];
          form.positionY = lon[1];
        });
      });
      onLoad(async () => {
        const {
          retCode,
          result
        } = await uni.Request.listByChargeUserId();
        if (retCode == "000") {
          let userList = result.map((item) => {
            return {
              id: item.userId,
              nickName: item.nickName
            };
          });
          state.userList = [userList];
        }
      });
      const __returned__ = { dateRef, formRef, state, form, rules: rules2, onSubmit, reactive: vue.reactive, ref: vue.ref, get onLoad() {
        return onLoad;
      }, get onShow() {
        return onShow;
      }, get moment() {
        return moment;
      }, get getTimestamp() {
        return getTimestamp;
      }, get eventBus() {
        return eventBus;
      }, get Upload() {
        return Upload;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$p(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_input = resolveEasycom(vue.resolveDynamicComponent("up-input"), __easycom_0$4);
    const _component_up_form_item = resolveEasycom(vue.resolveDynamicComponent("up-form-item"), __easycom_1$5);
    const _component_up_datetime_picker = resolveEasycom(vue.resolveDynamicComponent("up-datetime-picker"), __easycom_3$1);
    const _component_up_textarea = resolveEasycom(vue.resolveDynamicComponent("up-textarea"), __easycom_2);
    const _component_up_form = resolveEasycom(vue.resolveDynamicComponent("up-form"), __easycom_4$2);
    const _component_up_picker = resolveEasycom(vue.resolveDynamicComponent("up-picker"), __easycom_5);
    const _component_up_button = resolveEasycom(vue.resolveDynamicComponent("up-button"), __easycom_5$1);
    return vue.openBlock(), vue.createElementBlock("view", { class: "p-[16px] bg-white" }, [
      vue.createVNode(_component_up_form, {
        model: $setup.form,
        rules: $setup.rules,
        ref: "formRef",
        labelPosition: "top",
        labelWidth: "200"
      }, {
        default: vue.withCtx(() => [
          vue.createVNode(_component_up_form_item, {
            label: "取保候审人",
            prop: "nickName",
            borderBottom: "",
            required: ""
          }, {
            default: vue.withCtx(() => [
              vue.createElementVNode("view", {
                class: "flex-1",
                onClick: _cache[1] || (_cache[1] = ($event) => $setup.state.show = true)
              }, [
                vue.createVNode(_component_up_input, {
                  modelValue: $setup.form.nickName,
                  "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.form.nickName = $event),
                  placeholder: "请选择取保候审人",
                  readonly: "",
                  border: "bottom",
                  style: { "pointer-events": "none" }
                }, null, 8, ["modelValue"])
              ])
            ]),
            _: 1
            /* STABLE */
          }),
          vue.createVNode(_component_up_form_item, {
            label: "传唤时间",
            prop: "callTime1",
            borderBottom: "",
            required: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode(_component_up_datetime_picker, {
                hasInput: "",
                modelValue: $setup.form.callTime1,
                "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => $setup.form.callTime1 = $event),
                title: "传唤时间",
                mode: "datetime",
                onConfirm: $setup.state.selectDate,
                onClick: _cache[3] || (_cache[3] = ($event) => $setup.state.setDefault($setup.form.callTime1)),
                ref: "dateRef",
                placeholder: "请选择传唤时间"
              }, null, 8, ["modelValue", "onConfirm"])
            ]),
            _: 1
            /* STABLE */
          }),
          vue.createVNode(_component_up_form_item, {
            label: "传唤地点",
            prop: "address",
            borderBottom: "",
            required: ""
          }, {
            default: vue.withCtx(() => [
              vue.createElementVNode("view", {
                class: "flex-1",
                onClick: _cache[5] || (_cache[5] = (...args) => $setup.state.toMap && $setup.state.toMap(...args))
              }, [
                vue.createVNode(_component_up_input, {
                  modelValue: $setup.form.address,
                  "onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => $setup.form.address = $event),
                  border: "bottom",
                  readonly: "",
                  placeholder: "请选择传唤地点",
                  suffixIcon: "map-fill",
                  style: { "pointer-events": "none" }
                }, null, 8, ["modelValue"])
              ])
            ]),
            _: 1
            /* STABLE */
          }),
          vue.createVNode(_component_up_form_item, {
            label: "传唤内容",
            prop: "callContent",
            borderBottom: "",
            required: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode(_component_up_textarea, {
                modelValue: $setup.form.callContent,
                "onUpdate:modelValue": _cache[6] || (_cache[6] = ($event) => $setup.form.callContent = $event),
                placeholder: "请输入传唤内容",
                count: "",
                maxlength: "200"
              }, null, 8, ["modelValue"])
            ]),
            _: 1
            /* STABLE */
          }),
          vue.createVNode(_component_up_form_item, {
            label: "图片",
            prop: "filePathList",
            borderBottom: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode($setup["Upload"], {
                value: $setup.form.filePathList,
                "onUpdate:value": _cache[7] || (_cache[7] = ($event) => $setup.form.filePathList = $event),
                max: 3,
                pathType: 1
              }, null, 8, ["value"])
            ]),
            _: 1
            /* STABLE */
          })
        ]),
        _: 1
        /* STABLE */
      }, 8, ["model", "rules"]),
      vue.createVNode(_component_up_picker, {
        show: $setup.state.show,
        columns: $setup.state.userList,
        keyName: "nickName",
        onCancel: _cache[8] || (_cache[8] = ($event) => $setup.state.show = false),
        onConfirm: $setup.state.selectUser
      }, null, 8, ["show", "columns", "onConfirm"]),
      vue.createElementVNode("view", { class: "mt-[60px] w-full" }, [
        vue.createVNode(_component_up_button, {
          type: "primary",
          text: "发起申请",
          shape: "square",
          onClick: $setup.onSubmit
        })
      ])
    ]);
  }
  const PagesCallAdd = /* @__PURE__ */ _export_sfc(_sfc_main$q, [["render", _sfc_render$p], ["__scopeId", "data-v-488b694f"], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/call/add.vue"]]);
  const _sfc_main$p = {
    __name: "evaluate",
    setup(__props, { expose: __expose }) {
      __expose();
      const detailInfo = vue.ref("");
      const score = vue.ref(0);
      const form = vue.reactive({
        callRecordId: "",
        score: void 0,
        scoreDescription: ""
      });
      const onSubmit = async () => {
        uni.redirectTo({
          url: "/pages/call/detail?id=" + form.callRecordId
        });
      };
      onLoad(async (e) => {
        form.callRecordId = e.id;
        const {
          retCode,
          result
        } = await uni.Request.callDetail({
          callRecordId: e.id
        });
        if (retCode == "000")
          detailInfo.value = result;
        const res = await uni.Request.scoreRule({
          scoreRuleId: "7"
        });
        if (res.retCode == "000") {
          score.value = res.result.score + "";
          setTimeout(() => {
            form.score = score.value;
          }, 100);
        }
      });
      const __returned__ = { detailInfo, score, form, onSubmit, reactive: vue.reactive, ref: vue.ref, get onLoad() {
        return onLoad;
      }, get Description() {
        return Description;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$o(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_radio = resolveEasycom(vue.resolveDynamicComponent("up-radio"), __easycom_0$1);
    const _component_up_radio_group = resolveEasycom(vue.resolveDynamicComponent("up-radio-group"), __easycom_1$1);
    const _component_up_textarea = resolveEasycom(vue.resolveDynamicComponent("up-textarea"), __easycom_2);
    const _component_up_button = resolveEasycom(vue.resolveDynamicComponent("up-button"), __easycom_5$1);
    return vue.openBlock(), vue.createElementBlock("view", { class: "p-[16px] bg-white" }, [
      vue.createVNode($setup["Description"], {
        label: "取保候审人",
        value: $setup.detailInfo.nickName
      }, null, 8, ["value"]),
      vue.createVNode($setup["Description"], {
        label: "传唤时间",
        value: $setup.detailInfo.callTime
      }, null, 8, ["value"]),
      vue.createVNode($setup["Description"], { label: "评分" }, {
        value: vue.withCtx(() => [
          vue.createElementVNode("view", { class: "font-normal" }, [
            vue.createVNode(_component_up_radio_group, {
              modelValue: $setup.form.score,
              "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.form.score = $event),
              placement: "row"
            }, {
              default: vue.withCtx(() => [
                vue.createVNode(_component_up_radio, {
                  label: "+" + $setup.score,
                  name: $setup.score
                }, null, 8, ["label", "name"]),
                vue.createVNode(_component_up_radio, {
                  label: -$setup.score,
                  name: -$setup.score
                }, null, 8, ["label", "name"])
              ]),
              _: 1
              /* STABLE */
            }, 8, ["modelValue"])
          ])
        ]),
        _: 1
        /* STABLE */
      }),
      vue.createVNode($setup["Description"], { label: "评分说明" }, {
        value: vue.withCtx(() => [
          vue.createElementVNode("view", { class: "font-normal" }, [
            vue.createVNode(_component_up_textarea, {
              modelValue: $setup.form.scoreDescription,
              "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => $setup.form.scoreDescription = $event),
              placeholder: "请输入评分说明",
              count: "",
              maxlength: "200"
            }, null, 8, ["modelValue"])
          ])
        ]),
        _: 1
        /* STABLE */
      }),
      vue.createElementVNode("view", { class: "pt-[60px]" }, [
        vue.createVNode(_component_up_button, {
          type: "primary",
          text: "评价",
          shape: "square",
          onClick: $setup.onSubmit
        })
      ])
    ]);
  }
  const PagesCallEvaluate = /* @__PURE__ */ _export_sfc(_sfc_main$p, [["render", _sfc_render$o], ["__scopeId", "data-v-24d3af32"], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/call/evaluate.vue"]]);
  const _sfc_main$o = {
    __name: "detail",
    setup(__props, { expose: __expose }) {
      __expose();
      const userStore = useUserStore();
      const formRef = vue.ref();
      const form = vue.reactive({
        description: "",
        callRecordId: ""
      });
      const rules2 = vue.ref({
        description: [{
          type: "string",
          required: true,
          message: "请输入说明",
          trigger: ["blur", "change"]
        }]
      });
      const detailInfo = vue.ref({
        fileList: [{
          url: "https://img-s-msn-com.akamaized.net/tenant/amp/entityid/AAOEcdM.img"
        }, {
          url: "https://img-s-msn-com.akamaized.net/tenant/amp/entityid/AAOEcdM.img"
        }]
      });
      const toMap = () => {
        uni.navigateTo({
          url: `/pages/map/index?longitude=${detailInfo.value.positionX}&latitude=${detailInfo.value.positionY}`
        });
      };
      const onSubmit = async (type2) => {
        const valid = await formRef.value.validate();
        if (valid) {
          const {
            retCode,
            result
          } = await uni.Request.callHandle({
            callRecordId: form.callRecordId,
            description: form.description,
            callResult: type2
          });
          if (retCode == "000") {
            uni.showToast({
              icon: "none",
              title: "操作成功"
            });
            uni.navigateBack({
              delta: 1
            });
          }
        }
      };
      onLoad(async (e) => {
        form.callRecordId = e.id;
        let api = {
          "3": uni.Request.callAuditDetail,
          "5": uni.Request.callDetail
        };
        const {
          retCode,
          result
        } = await api[userStore.userInfo.type]({
          callRecordId: e.id
        });
        if (retCode == "000")
          detailInfo.value = result;
      });
      const __returned__ = { userStore, formRef, form, rules: rules2, detailInfo, toMap, onSubmit, ref: vue.ref, reactive: vue.reactive, get onLoad() {
        return onLoad;
      }, get useUserStore() {
        return useUserStore;
      }, get Upload() {
        return Upload;
      }, get Description() {
        return Description;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$n(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    const _component_u_line = resolveEasycom(vue.resolveDynamicComponent("u-line"), __easycom_0$7);
    const _component_up_line = resolveEasycom(vue.resolveDynamicComponent("up-line"), __easycom_0$7);
    const _component_up_textarea = resolveEasycom(vue.resolveDynamicComponent("up-textarea"), __easycom_2);
    const _component_up_form_item = resolveEasycom(vue.resolveDynamicComponent("up-form-item"), __easycom_1$5);
    const _component_up_form = resolveEasycom(vue.resolveDynamicComponent("up-form"), __easycom_4$2);
    const _component_up_button = resolveEasycom(vue.resolveDynamicComponent("up-button"), __easycom_5$1);
    return vue.openBlock(), vue.createElementBlock("view", { class: "p-[16px] bg-white" }, [
      vue.createVNode($setup["Description"], {
        label: "取保候审人",
        value: $setup.detailInfo.nickName
      }, null, 8, ["value"]),
      vue.createVNode($setup["Description"], {
        label: "传唤时间",
        value: $setup.detailInfo.callTime
      }, null, 8, ["value"]),
      vue.createVNode($setup["Description"], { label: "传唤地点" }, {
        value: vue.withCtx(() => [
          vue.createElementVNode("view", { class: "flex justify-between" }, [
            vue.createElementVNode(
              "view",
              { class: "" },
              vue.toDisplayString($setup.detailInfo.address),
              1
              /* TEXT */
            ),
            vue.createElementVNode("view", { class: "text-[#0055ff] font-normal" }, [
              vue.createVNode(_component_u_icon, {
                name: "../../static/icon/guide.png",
                size: "24",
                onClick: $setup.toMap
              })
            ])
          ])
        ]),
        _: 1
        /* STABLE */
      }),
      vue.createVNode($setup["Description"], {
        label: "传唤内容",
        value: $setup.detailInfo.callContent
      }, null, 8, ["value"]),
      vue.createVNode($setup["Upload"], { disabled: true }),
      $setup.detailInfo.callStatus != "0" ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 0 },
        [
          vue.createVNode(_component_u_line),
          vue.createElementVNode("view", { class: "" }, [
            vue.createElementVNode("view", { class: "text-[18px] font-bold my-[20px]" }, " 流程 "),
            vue.createElementVNode("view", { class: "flex w-full gap-16" }, [
              vue.createElementVNode("view", { class: "w-[60px] h-[60px] rounded-[6px] relative" }, [
                vue.createElementVNode("image", {
                  src: _imports_0$1,
                  mode: "",
                  class: "w-[60px] h-[60px] rounded-[6px]"
                }),
                vue.createVNode(_component_u_icon, {
                  name: "checkmark-circle-fill",
                  color: "#55aaff",
                  size: "20",
                  class: "absolute right-[-4px] z-10 top-[-4px]"
                })
              ]),
              vue.createElementVNode("view", { class: "flex-1 flex flex-col justify-between gap-20 text-[13px] text-[#999]" }, [
                vue.createElementVNode("view", { class: "" }, [
                  vue.createElementVNode(
                    "text",
                    { class: "text-[16px] font-bold text-[#333]" },
                    vue.toDisplayString($setup.detailInfo.callName),
                    1
                    /* TEXT */
                  ),
                  vue.createTextVNode(
                    " (" + vue.toDisplayString($setup.detailInfo.job ? "检察官" : "民警") + ") ",
                    1
                    /* TEXT */
                  )
                ]),
                vue.createElementVNode(
                  "view",
                  { class: "" },
                  vue.toDisplayString($setup.detailInfo.createTime),
                  1
                  /* TEXT */
                )
              ]),
              vue.createElementVNode("view", { class: "text-[#00aaff] text-right mt-[16px]" }, " 发起申请 ")
            ]),
            vue.createElementVNode("view", { class: "h-[30px] w-[60px] px-[16px] py-[10px]" }, [
              vue.createVNode(_component_up_line, {
                direction: "col",
                color: "#999"
              })
            ]),
            vue.createElementVNode("view", { class: "flex w-full gap-16" }, [
              vue.createElementVNode("view", { class: "w-[60px] h-[60px] rounded-[6px] relative" }, [
                vue.createElementVNode("image", {
                  src: _imports_0$1,
                  mode: "",
                  class: "w-[60px] h-[60px] rounded-[6px]"
                }),
                $setup.detailInfo.callStatus == "1" ? (vue.openBlock(), vue.createBlock(_component_u_icon, {
                  key: 0,
                  name: "checkmark-circle-fill",
                  color: "#55aaff",
                  size: "20",
                  class: "absolute right-[-4px] z-10 top-[-4px]"
                })) : vue.createCommentVNode("v-if", true),
                [2, 3].includes($setup.detailInfo.callStatus) ? (vue.openBlock(), vue.createBlock(_component_u_icon, {
                  key: 1,
                  name: "close-circle-fill",
                  color: "#f00000",
                  size: "20",
                  class: "absolute right-[-4px] z-10 top-[-4px]"
                })) : vue.createCommentVNode("v-if", true)
              ]),
              vue.createElementVNode("view", { class: "flex-1 flex flex-col justify-between gap-20 text-[13px] text-[#999]" }, [
                vue.createElementVNode("view", { class: "" }, [
                  vue.createElementVNode(
                    "text",
                    { class: "text-[16px] font-bold text-[#333]" },
                    vue.toDisplayString($setup.detailInfo.nickName),
                    1
                    /* TEXT */
                  ),
                  vue.createTextVNode(" (羁押人员) ")
                ]),
                vue.createElementVNode(
                  "view",
                  { class: "" },
                  vue.toDisplayString($setup.detailInfo.handleTime),
                  1
                  /* TEXT */
                ),
                $setup.detailInfo.description ? (vue.openBlock(), vue.createElementBlock(
                  "view",
                  {
                    key: 0,
                    class: "bg-[#eee] rounded-[6px] py-[4px] px-[6px]"
                  },
                  vue.toDisplayString($setup.detailInfo.description),
                  1
                  /* TEXT */
                )) : vue.createCommentVNode("v-if", true)
              ]),
              $setup.detailInfo.callStatus == "1" ? (vue.openBlock(), vue.createElementBlock("view", {
                key: 0,
                class: "text-[#00aaff] text-right mt-[16px]"
              }, " 已接受 ")) : vue.createCommentVNode("v-if", true),
              [2, 3].includes($setup.detailInfo.callStatus) ? (vue.openBlock(), vue.createElementBlock(
                "view",
                {
                  key: 1,
                  class: "text-[#f00] text-right mt-[16px]"
                },
                vue.toDisplayString($setup.detailInfo.callStatus == "2" ? "已拒绝" : "未响应"),
                1
                /* TEXT */
              )) : vue.createCommentVNode("v-if", true)
            ])
          ])
        ],
        64
        /* STABLE_FRAGMENT */
      )) : vue.createCommentVNode("v-if", true),
      $setup.detailInfo.callStatus == "0" && $setup.userStore.userInfo.type == "5" ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 1 },
        [
          vue.createVNode(_component_up_form, {
            model: $setup.form,
            rules: $setup.rules,
            ref: "formRef",
            labelPosition: "top",
            labelWidth: "200"
          }, {
            default: vue.withCtx(() => [
              vue.createVNode(_component_up_form_item, {
                label: "说明",
                prop: "description",
                borderBottom: "",
                required: ""
              }, {
                default: vue.withCtx(() => [
                  vue.createVNode(_component_up_textarea, {
                    modelValue: $setup.form.description,
                    "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.form.description = $event),
                    placeholder: "请输入说明",
                    count: "",
                    maxlength: "200"
                  }, null, 8, ["modelValue"])
                ]),
                _: 1
                /* STABLE */
              })
            ]),
            _: 1
            /* STABLE */
          }, 8, ["model", "rules"]),
          vue.createElementVNode("view", { class: "flex justify-between mt-[40px] gap-10" }, [
            vue.createVNode(_component_up_button, {
              text: "拒绝",
              shape: "circle",
              onClick: _cache[1] || (_cache[1] = ($event) => $setup.onSubmit(2))
            }),
            vue.createVNode(_component_up_button, {
              type: "primary",
              text: "同意",
              shape: "circle",
              onClick: _cache[2] || (_cache[2] = ($event) => $setup.onSubmit(1))
            })
          ])
        ],
        64
        /* STABLE_FRAGMENT */
      )) : vue.createCommentVNode("v-if", true)
    ]);
  }
  const PagesCallDetail = /* @__PURE__ */ _export_sfc(_sfc_main$o, [["render", _sfc_render$n], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/call/detail.vue"]]);
  const _sfc_main$n = {
    __name: "list",
    setup(__props, { expose: __expose }) {
      __expose();
      let {
        ctx: that
      } = vue.getCurrentInstance();
      const keyword = vue.ref("");
      const state = vue.reactive({
        list: [],
        pageNum: 1,
        userId: "",
        loadStatus: "loadmore",
        show: false
      });
      const back = () => {
        uni.navigateBack({
          delta: 1
        });
      };
      const toDeal = (item) => {
        if (item.spotCheckRecordId)
          uni.navigateTo({
            url: "/pages/check/finish?id=" + item.spotCheckRecordId
          });
        else {
          state.userId = item.userId;
          state.show = true;
        }
      };
      const onStart = async () => {
        const {
          retCode,
          retMessage
        } = await uni.Request.startCheck({
          userId: state.userId
        });
        if (retCode == "000") {
          uni.showToast({
            icon: "none",
            title: retMessage
          });
          state.show = false;
          onSearch();
        }
      };
      const onSearch = (nickName) => {
        state.list = [];
        state.pageNum = 1;
        getList(nickName);
      };
      const getList = async (nickName) => {
        state.loadStatus = "loading";
        const {
          retCode,
          result
        } = await uni.Request.listNonCustodialPage({
          pageSize: "6",
          nickName,
          pageNumber: state.pageNum
        });
        if (retCode == "000") {
          formatAppLog("log", "at pages/check/list.vue:122", 11, result);
          state.loadStatus = "loadmore";
          if (result && result.records.length) {
            state.list.push(...result.records);
          } else {
            state.loadStatus = "nomore";
          }
          formatAppLog("log", "at pages/check/list.vue:129", state.list);
        }
      };
      const scrolltolower = () => {
        if (state.loadStatus !== "loadmore")
          return;
        state.pageNum += 1;
        getList();
      };
      const toRecord = () => {
        getList();
        uni.navigateTo({
          url: "/pages/check/index"
        });
      };
      onShow(() => {
        onSearch();
      });
      const __returned__ = { get that() {
        return that;
      }, set that(v) {
        that = v;
      }, keyword, state, back, toDeal, onStart, onSearch, getList, scrolltolower, toRecord, reactive: vue.reactive, ref: vue.ref, getCurrentInstance: vue.getCurrentInstance, get onShow() {
        return onShow;
      }, get Empty() {
        return Empty;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$m(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_icon = resolveEasycom(vue.resolveDynamicComponent("up-icon"), __easycom_1$b);
    const _component_up_navbar = resolveEasycom(vue.resolveDynamicComponent("up-navbar"), __easycom_1);
    const _component_up_search = resolveEasycom(vue.resolveDynamicComponent("up-search"), __easycom_0$2);
    const _component_up_loadmore = resolveEasycom(vue.resolveDynamicComponent("up-loadmore"), __easycom_1$4);
    const _component_up_modal = resolveEasycom(vue.resolveDynamicComponent("up-modal"), __easycom_4$3);
    return vue.openBlock(), vue.createElementBlock("view", { class: "" }, [
      vue.createVNode(_component_up_navbar, {
        title: "我的抽查",
        placeholder: ""
      }, {
        left: vue.withCtx(() => [
          vue.createElementVNode("view", { class: "u-nav-slot flex" }, [
            vue.createVNode(_component_up_icon, {
              name: "arrow-left",
              size: "19",
              onClick: $setup.back
            })
          ])
        ]),
        right: vue.withCtx(() => [
          vue.createElementVNode("view", {
            class: "text-[#55aaff]",
            onClick: $setup.toRecord
          }, " 抽查记录 ")
        ]),
        _: 1
        /* STABLE */
      }),
      vue.createElementVNode("view", null, [
        vue.createVNode(_component_up_search, {
          placeholder: "取保候审人姓名",
          modelValue: $setup.state.nickName,
          "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.state.nickName = $event),
          showAction: false,
          class: "pt-[10px] px-[10px]",
          onSearch: _cache[1] || (_cache[1] = ($event) => $setup.onSearch($setup.state.nickName))
        }, null, 8, ["modelValue"]),
        $setup.state.list.length ? (vue.openBlock(), vue.createElementBlock(
          "scroll-view",
          {
            key: 0,
            class: "h-[90vh]",
            "scroll-y": "",
            onScrolltolower: $setup.scrolltolower
          },
          [
            (vue.openBlock(true), vue.createElementBlock(
              vue.Fragment,
              null,
              vue.renderList($setup.state.list, (item) => {
                return vue.openBlock(), vue.createElementBlock("view", {
                  class: "relative text-[#666] bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px] pb-[24px] flex items-center",
                  key: item,
                  onClick: ($event) => $setup.toDeal(item)
                }, [
                  vue.createElementVNode("image", {
                    src: _imports_0,
                    mode: "",
                    class: "w-[72px] h-[72px] rounded-[4px] mr-[10px]"
                  }),
                  vue.createElementVNode("view", { class: "flex-1" }, [
                    vue.createElementVNode("view", null, [
                      vue.createElementVNode(
                        "text",
                        { class: "font-bold text-[18px] text-[#333]" },
                        vue.toDisplayString(item.nickName),
                        1
                        /* TEXT */
                      ),
                      vue.createElementVNode(
                        "text",
                        null,
                        " (" + vue.toDisplayString(item.accusationTypeStr) + ")",
                        1
                        /* TEXT */
                      )
                    ]),
                    vue.createElementVNode(
                      "view",
                      { class: "my-[10px]" },
                      " 上次抽查时间：" + vue.toDisplayString(item.newestCheckTime || "--"),
                      1
                      /* TEXT */
                    ),
                    vue.createElementVNode(
                      "view",
                      { class: "my-[10px]" },
                      " 共进行" + vue.toDisplayString(item.totalCheckNum) + "次抽查，" + vue.toDisplayString(item.errorCheckNum) + "次异常 ",
                      1
                      /* TEXT */
                    ),
                    vue.createElementVNode("view", { class: "" }, [
                      item.spotCheckRecordId ? (vue.openBlock(), vue.createElementBlock("view", {
                        key: 0,
                        class: "absolute right-[10px] bottom-[10px] text-[#f00]"
                      }, " 结束抽查 ")) : (vue.openBlock(), vue.createElementBlock("view", {
                        key: 1,
                        class: "absolute right-[10px] bottom-[10px] text-[#0055ff]"
                      }, " 开始抽查 "))
                    ])
                  ])
                ], 8, ["onClick"]);
              }),
              128
              /* KEYED_FRAGMENT */
            )),
            vue.createVNode(_component_up_loadmore, {
              status: $setup.state.loadStatus
            }, null, 8, ["status"])
          ],
          32
          /* NEED_HYDRATION */
        )) : (vue.openBlock(), vue.createBlock($setup["Empty"], {
          key: 1,
          text: "暂无取保候审人员"
        }))
      ]),
      vue.createVNode(_component_up_modal, {
        show: $setup.state.show,
        title: "是否开始抽查",
        onCancel: _cache[2] || (_cache[2] = ($event) => $setup.state.show = false),
        showCancelButton: true,
        content: "",
        onConfirm: $setup.onStart
      }, null, 8, ["show"])
    ]);
  }
  const PagesCheckList = /* @__PURE__ */ _export_sfc(_sfc_main$n, [["render", _sfc_render$m], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/check/list.vue"]]);
  const _sfc_main$m = {
    __name: "index",
    setup(__props, { expose: __expose }) {
      __expose();
      const state = vue.reactive({
        list: [],
        pageNum: 1,
        loadStatus: "loadmore"
      });
      const toDetail = (id) => {
        uni.navigateTo({
          url: "/pages/user/case/detail?id=" + id
        });
      };
      const getList = async () => {
        state.loadStatus = "loading";
        const {
          retCode,
          result
        } = await uni.Request.caseListPage({
          pageSize: "6",
          pageNumber: state.pageNum
        });
        if (retCode == "000") {
          formatAppLog("log", "at pages/user/case/index.vue:59", 11, result);
          state.loadStatus = "loadmore";
          if (result && result.records.length) {
            state.list.push(...result.records);
          } else {
            state.loadStatus = "nomore";
          }
          formatAppLog("log", "at pages/user/case/index.vue:66", state.list);
        }
      };
      const scrolltolower = () => {
        if (state.loadStatus !== "loadmore")
          return;
        state.pageNum += 1;
        getList();
      };
      onLoad(() => {
        getList();
      });
      const __returned__ = { state, toDetail, getList, scrolltolower, reactive: vue.reactive, ref: vue.ref, get onLoad() {
        return onLoad;
      }, get Empty() {
        return Empty;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$l(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_loadmore = resolveEasycom(vue.resolveDynamicComponent("up-loadmore"), __easycom_1$4);
    return vue.openBlock(), vue.createElementBlock("view", { class: "" }, [
      $setup.state.list.length ? (vue.openBlock(), vue.createElementBlock(
        "scroll-view",
        {
          key: 0,
          class: "h-[90vh]",
          "scroll-y": "",
          onScrolltolower: $setup.scrolltolower
        },
        [
          (vue.openBlock(true), vue.createElementBlock(
            vue.Fragment,
            null,
            vue.renderList($setup.state.list, (item) => {
              return vue.openBlock(), vue.createElementBlock("view", {
                class: "m-[2px] bg-white p-[10px] u-border-bottom flex items-center",
                key: item,
                onClick: ($event) => $setup.toDetail(item.caseId)
              }, [
                vue.createElementVNode("view", { class: "flex-1 pr-[10px]" }, [
                  vue.createElementVNode(
                    "view",
                    { class: "u-line-2 mb-[10px] font-bold" },
                    vue.toDisplayString(item.title),
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode(
                    "view",
                    { class: "text-[13px] text-[#999]" },
                    vue.toDisplayString(item.publishUnitName),
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode("view", { class: "text-[13px] text-[#999] flex justify-between" }, [
                    vue.createElementVNode(
                      "view",
                      { class: "" },
                      vue.toDisplayString(item.publishTime),
                      1
                      /* TEXT */
                    ),
                    vue.createElementVNode(
                      "view",
                      { class: "" },
                      " 阅读" + vue.toDisplayString(item.readNum),
                      1
                      /* TEXT */
                    )
                  ])
                ]),
                vue.createElementVNode("image", {
                  src: _imports_0,
                  mode: "",
                  class: "w-[100px] h-[80px] rounded-[8px]"
                })
              ], 8, ["onClick"]);
            }),
            128
            /* KEYED_FRAGMENT */
          )),
          vue.createVNode(_component_up_loadmore, {
            status: $setup.state.loadStatus
          }, null, 8, ["status"])
        ],
        32
        /* NEED_HYDRATION */
      )) : (vue.openBlock(), vue.createBlock($setup["Empty"], {
        key: 1,
        text: "暂无典型案例"
      }))
    ]);
  }
  const PagesUserCaseIndex = /* @__PURE__ */ _export_sfc(_sfc_main$m, [["render", _sfc_render$l], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/user/case/index.vue"]]);
  const block0 = (Comp) => {
    (Comp.$wxs || (Comp.$wxs = [])).push("handler");
    (Comp.$wxsModules || (Comp.$wxsModules = {}))["handler"] = "155ce918";
  };
  const _sfc_main$l = {
    name: "node",
    options: {},
    data() {
      return {
        ctrl: {}
      };
    },
    props: {
      name: String,
      attrs: {
        type: Object,
        default() {
          return {};
        }
      },
      childs: Array,
      opts: Array
    },
    components: {},
    mounted() {
      this.$nextTick(() => {
        for (this.root = this.$parent; this.root.$options.name !== "u-parse"; this.root = this.root.$parent)
          ;
      });
      if (this.opts[0]) {
        let i;
        for (i = this.childs.length; i--; ) {
          if (this.childs[i].name === "img")
            break;
        }
        if (i !== -1) {
          this.observer = uni.createIntersectionObserver(this).relativeToViewport({
            top: 500,
            bottom: 500
          });
          this.observer.observe("._img", (res) => {
            if (res.intersectionRatio) {
              this.$set(this.ctrl, "load", 1);
              this.observer.disconnect();
            }
          });
        }
      }
    },
    beforeUnmount() {
      if (this.observer) {
        this.observer.disconnect();
      }
    },
    methods: {
      /**
       * @description 播放视频事件
       * @param {Event} e
       */
      play(e) {
        this.root.$emit("play");
      },
      /**
       * @description 图片点击事件
       * @param {Event} e
       */
      imgTap(e) {
        const node2 = this.childs[e.currentTarget.dataset.i];
        if (node2.a) {
          this.linkTap(node2.a);
          return;
        }
        if (node2.attrs.ignore)
          return;
        node2.attrs.src = node2.attrs.src || node2.attrs["data-src"];
        this.root.$emit("imgTap", node2.attrs);
        if (this.root.previewImg) {
          uni.previewImage({
            current: parseInt(node2.attrs.i),
            urls: this.root.imgList
          });
        }
      },
      /**
       * @description 图片长按
       */
      imgLongTap(e) {
        const attrs = this.childs[e.currentTarget.dataset.i].attrs;
        if (this.opts[3] && !attrs.ignore) {
          uni.showActionSheet({
            itemList: ["保存图片"],
            success: () => {
              const save = (path) => {
                uni.saveImageToPhotosAlbum({
                  filePath: path,
                  success() {
                    uni.showToast({
                      title: "保存成功"
                    });
                  }
                });
              };
              if (this.root.imgList[attrs.i].startsWith("http")) {
                uni.downloadFile({
                  url: this.root.imgList[attrs.i],
                  success: (res) => save(res.tempFilePath)
                });
              } else {
                save(this.root.imgList[attrs.i]);
              }
            }
          });
        }
      },
      /**
       * @description 图片加载完成事件
       * @param {Event} e
       */
      imgLoad(e) {
        const i = e.currentTarget.dataset.i;
        if (!this.childs[i].w) {
          this.$set(this.ctrl, i, e.detail.width);
        } else if (this.opts[1] && !this.ctrl[i] || this.ctrl[i] === -1) {
          this.$set(this.ctrl, i, 1);
        }
        this.checkReady();
      },
      /**
       * @description 检查是否所有图片加载完毕
       */
      checkReady() {
        if (!this.root.lazyLoad) {
          this.root._unloadimgs -= 1;
          if (!this.root._unloadimgs) {
            setTimeout(() => {
              this.root.getRect().then((rect) => {
                this.root.$emit("ready", rect);
              }).catch(() => {
                this.root.$emit("ready", {});
              });
            }, 350);
          }
        }
      },
      /**
       * @description 链接点击事件
       * @param {Event} e
       */
      linkTap(e) {
        const node2 = e.currentTarget ? this.childs[e.currentTarget.dataset.i] : {};
        const attrs = node2.attrs || e;
        const href = attrs.href;
        this.root.$emit("linkTap", Object.assign({
          innerText: this.root.getText(node2.children || [])
          // 链接内的文本内容
        }, attrs));
        if (href) {
          if (href[0] === "#") {
            this.root.navigateTo(href.substring(1)).catch(() => {
            });
          } else if (href.split("?")[0].includes("://")) {
            if (this.root.copyLink) {
              plus.runtime.openWeb(href);
            }
          } else {
            uni.navigateTo({
              url: href,
              fail() {
                uni.switchTab({
                  url: href,
                  fail() {
                  }
                });
              }
            });
          }
        }
      },
      /**
       * @description 错误事件
       * @param {Event} e
       */
      mediaError(e) {
        const i = e.currentTarget.dataset.i;
        const node2 = this.childs[i];
        if (node2.name === "video" || node2.name === "audio") {
          let index2 = (this.ctrl[i] || 0) + 1;
          if (index2 > node2.src.length) {
            index2 = 0;
          }
          if (index2 < node2.src.length) {
            this.$set(this.ctrl, i, index2);
            return;
          }
        } else if (node2.name === "img") {
          if (this.opts[2]) {
            this.$set(this.ctrl, i, -1);
          }
          this.checkReady();
        }
        if (this.root) {
          this.root.$emit("error", {
            source: node2.name,
            attrs: node2.attrs,
            errMsg: e.detail.errMsg
          });
        }
      }
    }
  };
  function _sfc_render$k(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_node = vue.resolveComponent("node", true);
    return vue.openBlock(), vue.createElementBlock("view", {
      id: $props.attrs.id,
      class: vue.normalizeClass("_block _" + $props.name + " " + $props.attrs.class),
      style: vue.normalizeStyle($props.attrs.style)
    }, [
      (vue.openBlock(true), vue.createElementBlock(
        vue.Fragment,
        null,
        vue.renderList($props.childs, (n, i) => {
          return vue.openBlock(), vue.createElementBlock(
            vue.Fragment,
            { key: i },
            [
              vue.createCommentVNode(" 图片 "),
              vue.createCommentVNode(" 占位图 "),
              n.name === "img" && !n.t && ($props.opts[1] && !$data.ctrl[i] || $data.ctrl[i] < 0) ? (vue.openBlock(), vue.createElementBlock("image", {
                key: 0,
                class: "_img",
                style: vue.normalizeStyle(n.attrs.style),
                src: $data.ctrl[i] < 0 ? $props.opts[2] : $props.opts[1],
                mode: "widthFix"
              }, null, 12, ["src"])) : vue.createCommentVNode("v-if", true),
              vue.createCommentVNode(" 显示图片 "),
              vue.createCommentVNode(" 表格中的图片，使用 rich-text 防止大小不正确 "),
              n.name === "img" && n.t ? (vue.openBlock(), vue.createElementBlock("rich-text", {
                key: 1,
                style: vue.normalizeStyle("display:" + n.t),
                nodes: "<img class='_img' style='" + n.attrs.style + "' src='" + n.attrs.src + "'>",
                "data-i": i,
                onClick: _cache[0] || (_cache[0] = vue.withModifiers((...args) => $options.imgTap && $options.imgTap(...args), ["stop"]))
              }, null, 12, ["nodes", "data-i"])) : n.name === "img" ? (vue.openBlock(), vue.createElementBlock("image", {
                key: 2,
                id: n.attrs.id,
                class: vue.normalizeClass("_img " + n.attrs.class),
                style: vue.normalizeStyle(($data.ctrl[i] === -1 ? "display:none;" : "") + "width:" + ($data.ctrl[i] || 1) + "px;" + n.attrs.style),
                src: n.attrs.src || ($data.ctrl.load ? n.attrs["data-src"] : ""),
                mode: !n.h ? "widthFix" : !n.w ? "heightFix" : "",
                "data-i": i,
                onLoad: _cache[1] || (_cache[1] = (...args) => $options.imgLoad && $options.imgLoad(...args)),
                onError: _cache[2] || (_cache[2] = (...args) => $options.mediaError && $options.mediaError(...args)),
                onClick: _cache[3] || (_cache[3] = vue.withModifiers((...args) => $options.imgTap && $options.imgTap(...args), ["stop"])),
                onLongpress: _cache[4] || (_cache[4] = (...args) => $options.imgLongTap && $options.imgLongTap(...args))
              }, null, 46, ["id", "src", "mode", "data-i"])) : n.text ? (vue.openBlock(), vue.createElementBlock(
                vue.Fragment,
                { key: 3 },
                [
                  vue.createCommentVNode(" 文本 "),
                  vue.createElementVNode(
                    "text",
                    { decode: "" },
                    vue.toDisplayString(n.text),
                    1
                    /* TEXT */
                  )
                ],
                2112
                /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
              )) : n.name === "br" ? (vue.openBlock(), vue.createElementBlock("text", { key: 4 }, "\\n")) : n.name === "a" ? (vue.openBlock(), vue.createElementBlock(
                vue.Fragment,
                { key: 5 },
                [
                  vue.createCommentVNode(" 链接 "),
                  vue.createElementVNode("view", {
                    id: n.attrs.id,
                    class: vue.normalizeClass((n.attrs.href ? "_a " : "") + n.attrs.class),
                    "hover-class": "_hover",
                    style: vue.normalizeStyle("display:inline;" + n.attrs.style),
                    "data-i": i,
                    onClick: _cache[5] || (_cache[5] = vue.withModifiers((...args) => $options.linkTap && $options.linkTap(...args), ["stop"]))
                  }, [
                    vue.createVNode(_component_node, {
                      name: "span",
                      childs: n.children,
                      opts: $props.opts,
                      style: { "display": "inherit" }
                    }, null, 8, ["childs", "opts"])
                  ], 14, ["id", "data-i"])
                ],
                2112
                /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
              )) : n.html ? (vue.openBlock(), vue.createElementBlock(
                vue.Fragment,
                { key: 6 },
                [
                  vue.createCommentVNode(" 视频 "),
                  vue.createElementVNode("view", {
                    id: n.attrs.id,
                    class: vue.normalizeClass("_video " + n.attrs.class),
                    style: vue.normalizeStyle(n.attrs.style),
                    innerHTML: n.html,
                    onVplay: _cache[6] || (_cache[6] = vue.withModifiers((...args) => $options.play && $options.play(...args), ["stop"]))
                  }, null, 46, ["id", "innerHTML"])
                ],
                2112
                /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
              )) : n.name === "iframe" ? (vue.openBlock(), vue.createElementBlock("iframe", {
                key: 7,
                style: vue.normalizeStyle(n.attrs.style),
                allowfullscreen: n.attrs.allowfullscreen,
                frameborder: n.attrs.frameborder,
                src: n.attrs.src
              }, null, 12, ["allowfullscreen", "frameborder", "src"])) : n.name === "embed" ? (vue.openBlock(), vue.createElementBlock("embed", {
                key: 8,
                style: vue.normalizeStyle(n.attrs.style),
                src: n.attrs.src
              }, null, 12, ["src"])) : n.name === "table" && n.c || n.name === "li" ? (vue.openBlock(), vue.createElementBlock("view", {
                key: 9,
                id: n.attrs.id,
                class: vue.normalizeClass("_" + n.name + " " + n.attrs.class),
                style: vue.normalizeStyle(n.attrs.style)
              }, [
                n.name === "li" ? (vue.openBlock(), vue.createBlock(_component_node, {
                  key: 0,
                  childs: n.children,
                  opts: $props.opts
                }, null, 8, ["childs", "opts"])) : (vue.openBlock(true), vue.createElementBlock(
                  vue.Fragment,
                  { key: 1 },
                  vue.renderList(n.children, (tbody, x) => {
                    return vue.openBlock(), vue.createElementBlock(
                      "view",
                      {
                        key: x,
                        class: vue.normalizeClass("_" + tbody.name + " " + tbody.attrs.class),
                        style: vue.normalizeStyle(tbody.attrs.style)
                      },
                      [
                        tbody.name === "td" || tbody.name === "th" ? (vue.openBlock(), vue.createBlock(_component_node, {
                          key: 0,
                          childs: tbody.children,
                          opts: $props.opts
                        }, null, 8, ["childs", "opts"])) : (vue.openBlock(true), vue.createElementBlock(
                          vue.Fragment,
                          { key: 1 },
                          vue.renderList(tbody.children, (tr, y) => {
                            return vue.openBlock(), vue.createElementBlock(
                              vue.Fragment,
                              { key: y },
                              [
                                tr.name === "td" || tr.name === "th" ? (vue.openBlock(), vue.createElementBlock(
                                  "view",
                                  {
                                    key: 0,
                                    class: vue.normalizeClass("_" + tr.name + " " + tr.attrs.class),
                                    style: vue.normalizeStyle(tr.attrs.style)
                                  },
                                  [
                                    vue.createVNode(_component_node, {
                                      childs: tr.children,
                                      opts: $props.opts
                                    }, null, 8, ["childs", "opts"])
                                  ],
                                  6
                                  /* CLASS, STYLE */
                                )) : (vue.openBlock(), vue.createElementBlock(
                                  "view",
                                  {
                                    key: 1,
                                    class: vue.normalizeClass("_" + tr.name + " " + tr.attrs.class),
                                    style: vue.normalizeStyle(tr.attrs.style)
                                  },
                                  [
                                    (vue.openBlock(true), vue.createElementBlock(
                                      vue.Fragment,
                                      null,
                                      vue.renderList(tr.children, (td, z) => {
                                        return vue.openBlock(), vue.createElementBlock(
                                          "view",
                                          {
                                            key: z,
                                            class: vue.normalizeClass("_" + td.name + " " + td.attrs.class),
                                            style: vue.normalizeStyle(td.attrs.style)
                                          },
                                          [
                                            vue.createVNode(_component_node, {
                                              childs: td.children,
                                              opts: $props.opts
                                            }, null, 8, ["childs", "opts"])
                                          ],
                                          6
                                          /* CLASS, STYLE */
                                        );
                                      }),
                                      128
                                      /* KEYED_FRAGMENT */
                                    ))
                                  ],
                                  6
                                  /* CLASS, STYLE */
                                ))
                              ],
                              64
                              /* STABLE_FRAGMENT */
                            );
                          }),
                          128
                          /* KEYED_FRAGMENT */
                        ))
                      ],
                      6
                      /* CLASS, STYLE */
                    );
                  }),
                  128
                  /* KEYED_FRAGMENT */
                ))
              ], 14, ["id"])) : !n.c ? (vue.openBlock(), vue.createElementBlock(
                vue.Fragment,
                { key: 10 },
                [
                  vue.createCommentVNode(" 富文本 "),
                  vue.createElementVNode("rich-text", {
                    id: n.attrs.id,
                    style: vue.normalizeStyle(n.f + ";display:inline"),
                    preview: false,
                    selectable: $props.opts[4],
                    "user-select": $props.opts[4],
                    nodes: [n]
                  }, null, 12, ["id", "selectable", "user-select", "nodes"])
                ],
                2112
                /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
              )) : n.c === 2 ? (vue.openBlock(), vue.createElementBlock(
                vue.Fragment,
                { key: 11 },
                [
                  vue.createCommentVNode(" 继续递归 "),
                  vue.createElementVNode("view", {
                    id: n.attrs.id,
                    class: vue.normalizeClass("_block _" + n.name + " " + n.attrs.class),
                    style: vue.normalizeStyle(n.f + ";" + n.attrs.style)
                  }, [
                    (vue.openBlock(true), vue.createElementBlock(
                      vue.Fragment,
                      null,
                      vue.renderList(n.children, (n2, j) => {
                        return vue.openBlock(), vue.createBlock(_component_node, {
                          key: j,
                          style: vue.normalizeStyle(n2.f),
                          name: n2.name,
                          attrs: n2.attrs,
                          childs: n2.children,
                          opts: $props.opts
                        }, null, 8, ["style", "name", "attrs", "childs", "opts"]);
                      }),
                      128
                      /* KEYED_FRAGMENT */
                    ))
                  ], 14, ["id"])
                ],
                2112
                /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
              )) : (vue.openBlock(), vue.createBlock(_component_node, {
                key: 12,
                style: vue.normalizeStyle(n.f),
                name: n.name,
                attrs: n.attrs,
                childs: n.children,
                opts: $props.opts
              }, null, 8, ["style", "name", "attrs", "childs", "opts"]))
            ],
            64
            /* STABLE_FRAGMENT */
          );
        }),
        128
        /* KEYED_FRAGMENT */
      ))
    ], 14, ["id"]);
  }
  if (typeof block0 === "function")
    block0(_sfc_main$l);
  const node = /* @__PURE__ */ _export_sfc(_sfc_main$l, [["render", _sfc_render$k], ["__scopeId", "data-v-1200d422"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-parse/node/node.vue"]]);
  const config = {
    // 信任的标签（保持标签名不变）
    trustTags: makeMap("a,abbr,ad,audio,b,blockquote,br,code,col,colgroup,dd,del,dl,dt,div,em,fieldset,h1,h2,h3,h4,h5,h6,hr,i,img,ins,label,legend,li,ol,p,q,ruby,rt,source,span,strong,sub,sup,table,tbody,td,tfoot,th,thead,tr,title,ul,video"),
    // 块级标签（转为 div，其他的非信任标签转为 span）
    blockTags: makeMap("address,article,aside,body,caption,center,cite,footer,header,html,nav,pre,section"),
    // 行内标签
    inlineTags: makeMap("abbr,b,big,code,del,em,i,ins,label,q,small,span,strong,sub,sup"),
    // 要移除的标签
    ignoreTags: makeMap("area,base,canvas,embed,frame,head,iframe,input,link,map,meta,param,rp,script,source,style,textarea,title,track,wbr"),
    // 自闭合的标签
    voidTags: makeMap("area,base,br,col,circle,ellipse,embed,frame,hr,img,input,line,link,meta,param,path,polygon,rect,source,track,use,wbr"),
    // html 实体
    entities: {
      lt: "<",
      gt: ">",
      quot: '"',
      apos: "'",
      ensp: " ",
      emsp: " ",
      nbsp: " ",
      semi: ";",
      ndash: "–",
      mdash: "—",
      middot: "·",
      lsquo: "‘",
      rsquo: "’",
      ldquo: "“",
      rdquo: "”",
      bull: "•",
      hellip: "…",
      larr: "←",
      uarr: "↑",
      rarr: "→",
      darr: "↓"
    },
    // 默认的标签样式
    tagStyle: {
      address: "font-style:italic",
      big: "display:inline;font-size:1.2em",
      caption: "display:table-caption;text-align:center",
      center: "text-align:center",
      cite: "font-style:italic",
      dd: "margin-left:40px",
      mark: "background-color:yellow",
      pre: "font-family:monospace;white-space:pre",
      s: "text-decoration:line-through",
      small: "display:inline;font-size:0.8em",
      strike: "text-decoration:line-through",
      u: "text-decoration:underline"
    },
    // svg 大小写对照表
    svgDict: {
      animatetransform: "animateTransform",
      lineargradient: "linearGradient",
      viewbox: "viewBox",
      attributename: "attributeName",
      repeatcount: "repeatCount",
      repeatdur: "repeatDur"
    }
  };
  const tagSelector = {};
  const {
    windowWidth
  } = uni.getSystemInfoSync();
  const blankChar = makeMap(" ,\r,\n,	,\f");
  let idIndex = 0;
  config.ignoreTags.iframe = void 0;
  config.trustTags.iframe = true;
  config.ignoreTags.embed = void 0;
  config.trustTags.embed = true;
  function makeMap(str) {
    const map = /* @__PURE__ */ Object.create(null);
    const list = str.split(",");
    for (let i = list.length; i--; ) {
      map[list[i]] = true;
    }
    return map;
  }
  function decodeEntity(str, amp) {
    let i = str.indexOf("&");
    while (i !== -1) {
      const j = str.indexOf(";", i + 3);
      let code2;
      if (j === -1)
        break;
      if (str[i + 1] === "#") {
        code2 = parseInt((str[i + 2] === "x" ? "0" : "") + str.substring(i + 2, j));
        if (!isNaN(code2)) {
          str = str.substr(0, i) + String.fromCharCode(code2) + str.substr(j + 1);
        }
      } else {
        code2 = str.substring(i + 1, j);
        if (config.entities[code2] || code2 === "amp" && amp) {
          str = str.substr(0, i) + (config.entities[code2] || "&") + str.substr(j + 1);
        }
      }
      i = str.indexOf("&", i + 1);
    }
    return str;
  }
  function mergeNodes(nodes) {
    let i = nodes.length - 1;
    for (let j = i; j >= -1; j--) {
      if (j === -1 || nodes[j].c || !nodes[j].name || nodes[j].name !== "div" && nodes[j].name !== "p" && nodes[j].name[0] !== "h" || (nodes[j].attrs.style || "").includes("inline")) {
        if (i - j >= 5) {
          nodes.splice(j + 1, i - j, {
            name: "div",
            attrs: {},
            children: nodes.slice(j + 1, i + 1)
          });
        }
        i = j - 1;
      }
    }
  }
  function Parser(vm) {
    this.options = vm || {};
    this.tagStyle = Object.assign({}, config.tagStyle, this.options.tagStyle);
    this.imgList = vm.imgList || [];
    this.imgList._unloadimgs = 0;
    this.plugins = vm.plugins || [];
    this.attrs = /* @__PURE__ */ Object.create(null);
    this.stack = [];
    this.nodes = [];
    this.pre = (this.options.containerStyle || "").includes("white-space") && this.options.containerStyle.includes("pre") ? 2 : 0;
  }
  Parser.prototype.parse = function(content) {
    for (let i = this.plugins.length; i--; ) {
      if (this.plugins[i].onUpdate) {
        content = this.plugins[i].onUpdate(content, config) || content;
      }
    }
    new Lexer(this).parse(content);
    while (this.stack.length) {
      this.popNode();
    }
    if (this.nodes.length > 50) {
      mergeNodes(this.nodes);
    }
    return this.nodes;
  };
  Parser.prototype.expose = function() {
    for (let i = this.stack.length; i--; ) {
      const item = this.stack[i];
      if (item.c || item.name === "a" || item.name === "video" || item.name === "audio")
        return;
      item.c = 1;
    }
  };
  Parser.prototype.hook = function(node2) {
    for (let i = this.plugins.length; i--; ) {
      if (this.plugins[i].onParse && this.plugins[i].onParse(node2, this) === false) {
        return false;
      }
    }
    return true;
  };
  Parser.prototype.getUrl = function(url2) {
    const domain = this.options.domain;
    if (url2[0] === "/") {
      if (url2[1] === "/") {
        url2 = (domain ? domain.split("://")[0] : "http") + ":" + url2;
      } else if (domain) {
        url2 = domain + url2;
      } else {
        url2 = plus.io.convertLocalFileSystemURL(url2);
      }
    } else if (!url2.includes("data:") && !url2.includes("://")) {
      if (domain) {
        url2 = domain + "/" + url2;
      } else {
        url2 = plus.io.convertLocalFileSystemURL(url2);
      }
    }
    return url2;
  };
  Parser.prototype.parseStyle = function(node2) {
    const attrs = node2.attrs;
    const list = (this.tagStyle[node2.name] || "").split(";").concat((attrs.style || "").split(";"));
    const styleObj = {};
    let tmp = "";
    if (attrs.id && !this.xml) {
      if (this.options.useAnchor) {
        this.expose();
      } else if (node2.name !== "img" && node2.name !== "a" && node2.name !== "video" && node2.name !== "audio") {
        attrs.id = void 0;
      }
    }
    if (attrs.width) {
      styleObj.width = parseFloat(attrs.width) + (attrs.width.includes("%") ? "%" : "px");
      attrs.width = void 0;
    }
    if (attrs.height) {
      styleObj.height = parseFloat(attrs.height) + (attrs.height.includes("%") ? "%" : "px");
      attrs.height = void 0;
    }
    for (let i = 0, len = list.length; i < len; i++) {
      const info = list[i].split(":");
      if (info.length < 2)
        continue;
      const key = info.shift().trim().toLowerCase();
      let value2 = info.join(":").trim();
      if (value2[0] === "-" && value2.lastIndexOf("-") > 0 || value2.includes("safe")) {
        tmp += `;${key}:${value2}`;
      } else if (!styleObj[key] || value2.includes("import") || !styleObj[key].includes("import")) {
        if (value2.includes("url")) {
          let j = value2.indexOf("(") + 1;
          if (j) {
            while (value2[j] === '"' || value2[j] === "'" || blankChar[value2[j]]) {
              j++;
            }
            value2 = value2.substr(0, j) + this.getUrl(value2.substr(j));
          }
        } else if (value2.includes("rpx")) {
          value2 = value2.replace(/[0-9.]+\s*rpx/g, ($) => parseFloat($) * windowWidth / 750 + "px");
        }
        styleObj[key] = value2;
      }
    }
    node2.attrs.style = tmp;
    return styleObj;
  };
  Parser.prototype.onTagName = function(name) {
    this.tagName = this.xml ? name : name.toLowerCase();
    if (this.tagName === "svg") {
      this.xml = (this.xml || 0) + 1;
    }
  };
  Parser.prototype.onAttrName = function(name) {
    name = this.xml ? name : name.toLowerCase();
    if (name.substr(0, 5) === "data-") {
      if (name === "data-src" && !this.attrs.src) {
        this.attrName = "src";
      } else if (this.tagName === "img" || this.tagName === "a") {
        this.attrName = name;
      } else {
        this.attrName = void 0;
      }
    } else {
      this.attrName = name;
      this.attrs[name] = "T";
    }
  };
  Parser.prototype.onAttrVal = function(val) {
    const name = this.attrName || "";
    if (name === "style" || name === "href") {
      this.attrs[name] = decodeEntity(val, true);
    } else if (name.includes("src")) {
      this.attrs[name] = this.getUrl(decodeEntity(val, true));
    } else if (name) {
      this.attrs[name] = val;
    }
  };
  Parser.prototype.onOpenTag = function(selfClose) {
    const node2 = /* @__PURE__ */ Object.create(null);
    node2.name = this.tagName;
    node2.attrs = this.attrs;
    if (this.options.nodes.length) {
      node2.type = "node";
    }
    this.attrs = /* @__PURE__ */ Object.create(null);
    const attrs = node2.attrs;
    const parent = this.stack[this.stack.length - 1];
    const siblings = parent ? parent.children : this.nodes;
    const close = this.xml ? selfClose : config.voidTags[node2.name];
    if (tagSelector[node2.name]) {
      attrs.class = tagSelector[node2.name] + (attrs.class ? " " + attrs.class : "");
    }
    if (node2.name === "embed") {
      this.expose();
    }
    if (node2.name === "video" || node2.name === "audio") {
      if (node2.name === "video" && !attrs.id) {
        attrs.id = "v" + idIndex++;
      }
      if (!attrs.controls && !attrs.autoplay) {
        attrs.controls = "T";
      }
      node2.src = [];
      if (attrs.src) {
        node2.src.push(attrs.src);
        attrs.src = void 0;
      }
      this.expose();
    }
    if (close) {
      if (!this.hook(node2) || config.ignoreTags[node2.name]) {
        if (node2.name === "base" && !this.options.domain) {
          this.options.domain = attrs.href;
        } else if (node2.name === "source" && parent && (parent.name === "video" || parent.name === "audio") && attrs.src) {
          parent.src.push(attrs.src);
        }
        return;
      }
      const styleObj = this.parseStyle(node2);
      if (node2.name === "img") {
        if (attrs.src) {
          if (attrs.src.includes("webp")) {
            node2.webp = "T";
          }
          if (attrs.src.includes("data:") && !attrs["original-src"]) {
            attrs.ignore = "T";
          }
          if (!attrs.ignore || node2.webp || attrs.src.includes("cloud://")) {
            for (let i = this.stack.length; i--; ) {
              const item = this.stack[i];
              if (item.name === "a") {
                node2.a = item.attrs;
              }
              if (item.name === "table" && !node2.webp && !attrs.src.includes("cloud://")) {
                if (!styleObj.display || styleObj.display.includes("inline")) {
                  node2.t = "inline-block";
                } else {
                  node2.t = styleObj.display;
                }
                styleObj.display = void 0;
              }
              item.c = 1;
            }
            attrs.i = this.imgList.length.toString();
            let src = attrs["original-src"] || attrs.src;
            this.imgList.push(src);
            if (!node2.t) {
              this.imgList._unloadimgs += 1;
            }
            if (this.options.lazyLoad) {
              attrs["data-src"] = attrs.src;
              attrs.src = void 0;
            }
          }
        }
        if (styleObj.display === "inline") {
          styleObj.display = "";
        }
        if (attrs.ignore) {
          styleObj["max-width"] = styleObj["max-width"] || "100%";
          attrs.style += ";-webkit-touch-callout:none";
        }
        if (parseInt(styleObj.width) > windowWidth) {
          styleObj.height = void 0;
        }
        if (!isNaN(parseInt(styleObj.width))) {
          node2.w = "T";
        }
        if (!isNaN(parseInt(styleObj.height)) && (!styleObj.height.includes("%") || parent && (parent.attrs.style || "").includes("height"))) {
          node2.h = "T";
        }
      } else if (node2.name === "svg") {
        siblings.push(node2);
        this.stack.push(node2);
        this.popNode();
        return;
      }
      for (const key in styleObj) {
        if (styleObj[key]) {
          attrs.style += `;${key}:${styleObj[key].replace(" !important", "")}`;
        }
      }
      attrs.style = attrs.style.substr(1) || void 0;
    } else {
      if ((node2.name === "pre" || (attrs.style || "").includes("white-space") && attrs.style.includes("pre")) && this.pre !== 2) {
        this.pre = node2.pre = 1;
      }
      node2.children = [];
      this.stack.push(node2);
    }
    siblings.push(node2);
  };
  Parser.prototype.onCloseTag = function(name) {
    name = this.xml ? name : name.toLowerCase();
    let i;
    for (i = this.stack.length; i--; ) {
      if (this.stack[i].name === name)
        break;
    }
    if (i !== -1) {
      while (this.stack.length > i) {
        this.popNode();
      }
    } else if (name === "p" || name === "br") {
      const siblings = this.stack.length ? this.stack[this.stack.length - 1].children : this.nodes;
      siblings.push({
        name,
        attrs: {
          class: tagSelector[name] || "",
          style: this.tagStyle[name] || ""
        }
      });
    }
  };
  Parser.prototype.popNode = function() {
    const node2 = this.stack.pop();
    let attrs = node2.attrs;
    const children = node2.children;
    const parent = this.stack[this.stack.length - 1];
    const siblings = parent ? parent.children : this.nodes;
    if (!this.hook(node2) || config.ignoreTags[node2.name]) {
      if (node2.name === "title" && children.length && children[0].type === "text" && this.options.setTitle) {
        uni.setNavigationBarTitle({
          title: children[0].text
        });
      }
      siblings.pop();
      return;
    }
    if (node2.pre && this.pre !== 2) {
      this.pre = node2.pre = void 0;
      for (let i = this.stack.length; i--; ) {
        if (this.stack[i].pre) {
          this.pre = 1;
        }
      }
    }
    const styleObj = {};
    if (node2.name === "svg") {
      if (this.xml > 1) {
        this.xml--;
        return;
      }
      let src = "";
      const style = attrs.style;
      attrs.style = "";
      attrs.xmlns = "http://www.w3.org/2000/svg";
      (function traversal(node3) {
        if (node3.type === "text") {
          src += node3.text;
          return;
        }
        const name = config.svgDict[node3.name] || node3.name;
        src += "<" + name;
        for (const item in node3.attrs) {
          const val = node3.attrs[item];
          if (val) {
            src += ` ${config.svgDict[item] || item}="${val}"`;
          }
        }
        if (!node3.children) {
          src += "/>";
        } else {
          src += ">";
          for (let i = 0; i < node3.children.length; i++) {
            traversal(node3.children[i]);
          }
          src += "</" + name + ">";
        }
      })(node2);
      node2.name = "img";
      node2.attrs = {
        src: "data:image/svg+xml;utf8," + src.replace(/#/g, "%23"),
        style,
        ignore: "T"
      };
      node2.children = void 0;
      this.xml = false;
      return;
    }
    if (attrs.align) {
      if (node2.name === "table") {
        if (attrs.align === "center") {
          styleObj["margin-inline-start"] = styleObj["margin-inline-end"] = "auto";
        } else {
          styleObj.float = attrs.align;
        }
      } else {
        styleObj["text-align"] = attrs.align;
      }
      attrs.align = void 0;
    }
    if (attrs.dir) {
      styleObj.direction = attrs.dir;
      attrs.dir = void 0;
    }
    if (node2.name === "font") {
      if (attrs.color) {
        styleObj.color = attrs.color;
        attrs.color = void 0;
      }
      if (attrs.face) {
        styleObj["font-family"] = attrs.face;
        attrs.face = void 0;
      }
      if (attrs.size) {
        let size = parseInt(attrs.size);
        if (!isNaN(size)) {
          if (size < 1) {
            size = 1;
          } else if (size > 7) {
            size = 7;
          }
          styleObj["font-size"] = ["x-small", "small", "medium", "large", "x-large", "xx-large", "xxx-large"][size - 1];
        }
        attrs.size = void 0;
      }
    }
    if ((attrs.class || "").includes("align-center")) {
      styleObj["text-align"] = "center";
    }
    Object.assign(styleObj, this.parseStyle(node2));
    if (node2.name !== "table" && parseInt(styleObj.width) > windowWidth) {
      styleObj["max-width"] = "100%";
      styleObj["box-sizing"] = "border-box";
    }
    if (config.blockTags[node2.name]) {
      node2.name = "div";
    } else if (!config.trustTags[node2.name] && !this.xml) {
      node2.name = "span";
    }
    if (node2.name === "a" || node2.name === "ad" || node2.name === "iframe") {
      this.expose();
    } else if (node2.name === "video") {
      if ((styleObj.height || "").includes("auto")) {
        styleObj.height = void 0;
      }
      let str = '<video style="width:100%;height:100%"';
      for (const item in attrs) {
        if (attrs[item]) {
          str += " " + item + '="' + attrs[item] + '"';
        }
      }
      if (this.options.pauseVideo) {
        str += ` onplay="this.dispatchEvent(new CustomEvent('vplay',{bubbles:!0}));for(var e=document.getElementsByTagName('video'),t=0;t<e.length;t++)e[t]!=this&&e[t].pause()"`;
      }
      str += ">";
      for (let i = 0; i < node2.src.length; i++) {
        str += '<source src="' + node2.src[i] + '">';
      }
      str += "</video>";
      node2.html = str;
    } else if ((node2.name === "ul" || node2.name === "ol") && node2.c) {
      const types2 = {
        a: "lower-alpha",
        A: "upper-alpha",
        i: "lower-roman",
        I: "upper-roman"
      };
      if (types2[attrs.type]) {
        attrs.style += ";list-style-type:" + types2[attrs.type];
        attrs.type = void 0;
      }
      for (let i = children.length; i--; ) {
        if (children[i].name === "li") {
          children[i].c = 1;
        }
      }
    } else if (node2.name === "table") {
      let padding = parseFloat(attrs.cellpadding);
      let spacing = parseFloat(attrs.cellspacing);
      const border = parseFloat(attrs.border);
      const bordercolor = styleObj["border-color"];
      const borderstyle = styleObj["border-style"];
      if (node2.c) {
        if (isNaN(padding)) {
          padding = 2;
        }
        if (isNaN(spacing)) {
          spacing = 2;
        }
      }
      if (border) {
        attrs.style += `;border:${border}px ${borderstyle || "solid"} ${bordercolor || "gray"}`;
      }
      if (node2.flag && node2.c) {
        styleObj.display = "grid";
        if (spacing) {
          styleObj["grid-gap"] = spacing + "px";
          styleObj.padding = spacing + "px";
        } else if (border) {
          attrs.style += ";border-left:0;border-top:0";
        }
        const width = [];
        const trList = [];
        const cells = [];
        const map = {};
        (function traversal(nodes) {
          for (let i = 0; i < nodes.length; i++) {
            if (nodes[i].name === "tr") {
              trList.push(nodes[i]);
            } else {
              traversal(nodes[i].children || []);
            }
          }
        })(children);
        for (let row = 1; row <= trList.length; row++) {
          let col = 1;
          for (let j = 0; j < trList[row - 1].children.length; j++) {
            const td = trList[row - 1].children[j];
            if (td.name === "td" || td.name === "th") {
              while (map[row + "." + col]) {
                col++;
              }
              let style = td.attrs.style || "";
              let start = style.indexOf("width") ? style.indexOf(";width") : 0;
              if (start !== -1) {
                let end = style.indexOf(";", start + 6);
                if (end === -1) {
                  end = style.length;
                }
                if (!td.attrs.colspan) {
                  width[col] = style.substring(start ? start + 7 : 6, end);
                }
                style = style.substr(0, start) + style.substr(end);
              }
              style += ";display:flex";
              start = style.indexOf("vertical-align");
              if (start !== -1) {
                const val = style.substr(start + 15, 10);
                if (val.includes("middle")) {
                  style += ";align-items:center";
                } else if (val.includes("bottom")) {
                  style += ";align-items:flex-end";
                }
              } else {
                style += ";align-items:center";
              }
              start = style.indexOf("text-align");
              if (start !== -1) {
                const val = style.substr(start + 11, 10);
                if (val.includes("center")) {
                  style += ";justify-content: center";
                } else if (val.includes("right")) {
                  style += ";justify-content: right";
                }
              }
              style = (border ? `;border:${border}px ${borderstyle || "solid"} ${bordercolor || "gray"}` + (spacing ? "" : ";border-right:0;border-bottom:0") : "") + (padding ? `;padding:${padding}px` : "") + ";" + style;
              if (td.attrs.colspan) {
                style += `;grid-column-start:${col};grid-column-end:${col + parseInt(td.attrs.colspan)}`;
                if (!td.attrs.rowspan) {
                  style += `;grid-row-start:${row};grid-row-end:${row + 1}`;
                }
                col += parseInt(td.attrs.colspan) - 1;
              }
              if (td.attrs.rowspan) {
                style += `;grid-row-start:${row};grid-row-end:${row + parseInt(td.attrs.rowspan)}`;
                if (!td.attrs.colspan) {
                  style += `;grid-column-start:${col};grid-column-end:${col + 1}`;
                }
                for (let rowspan = 1; rowspan < td.attrs.rowspan; rowspan++) {
                  for (let colspan = 0; colspan < (td.attrs.colspan || 1); colspan++) {
                    map[row + rowspan + "." + (col - colspan)] = 1;
                  }
                }
              }
              if (style) {
                td.attrs.style = style;
              }
              cells.push(td);
              col++;
            }
          }
          if (row === 1) {
            let temp = "";
            for (let i = 1; i < col; i++) {
              temp += (width[i] ? width[i] : "auto") + " ";
            }
            styleObj["grid-template-columns"] = temp;
          }
        }
        node2.children = cells;
      } else {
        if (node2.c) {
          styleObj.display = "table";
        }
        if (!isNaN(spacing)) {
          styleObj["border-spacing"] = spacing + "px";
        }
        if (border || padding) {
          (function traversal(nodes) {
            for (let i = 0; i < nodes.length; i++) {
              const td = nodes[i];
              if (td.name === "th" || td.name === "td") {
                if (border) {
                  td.attrs.style = `border:${border}px ${borderstyle || "solid"} ${bordercolor || "gray"};${td.attrs.style || ""}`;
                }
                if (padding) {
                  td.attrs.style = `padding:${padding}px;${td.attrs.style || ""}`;
                }
              } else if (td.children) {
                traversal(td.children);
              }
            }
          })(children);
        }
      }
      if (this.options.scrollTable && !(attrs.style || "").includes("inline")) {
        const table = Object.assign({}, node2);
        node2.name = "div";
        node2.attrs = {
          style: "overflow:auto"
        };
        node2.children = [table];
        attrs = table.attrs;
      }
    } else if ((node2.name === "td" || node2.name === "th") && (attrs.colspan || attrs.rowspan)) {
      for (let i = this.stack.length; i--; ) {
        if (this.stack[i].name === "table") {
          this.stack[i].flag = 1;
          break;
        }
      }
    } else if (node2.name === "ruby") {
      node2.name = "span";
      for (let i = 0; i < children.length - 1; i++) {
        if (children[i].type === "text" && children[i + 1].name === "rt") {
          children[i] = {
            name: "div",
            attrs: {
              style: "display:inline-block;text-align:center"
            },
            children: [{
              name: "div",
              attrs: {
                style: "font-size:50%;" + (children[i + 1].attrs.style || "")
              },
              children: children[i + 1].children
            }, children[i]]
          };
          children.splice(i + 1, 1);
        }
      }
    } else if (node2.c) {
      (function traversal(node3) {
        node3.c = 2;
        for (let i = node3.children.length; i--; ) {
          const child = node3.children[i];
          if (child.name && (config.inlineTags[child.name] || (child.attrs.style || "").includes("inline") && child.children) && !child.c) {
            traversal(child);
          }
          if (!child.c || child.name === "table") {
            node3.c = 1;
          }
        }
      })(node2);
    }
    if ((styleObj.display || "").includes("flex") && !node2.c) {
      for (let i = children.length; i--; ) {
        const item = children[i];
        if (item.f) {
          item.attrs.style = (item.attrs.style || "") + item.f;
          item.f = void 0;
        }
      }
    }
    const flex = parent && ((parent.attrs.style || "").includes("flex") || (parent.attrs.style || "").includes("grid")) && !node2.c;
    if (flex) {
      node2.f = ";max-width:100%";
    }
    if (children.length >= 50 && node2.c && !(styleObj.display || "").includes("flex")) {
      mergeNodes(children);
    }
    for (const key in styleObj) {
      if (styleObj[key]) {
        const val = `;${key}:${styleObj[key].replace(" !important", "")}`;
        if (flex && (key.includes("flex") && key !== "flex-direction" || key === "align-self" || key.includes("grid") || styleObj[key][0] === "-" || key.includes("width") && val.includes("%"))) {
          node2.f += val;
          if (key === "width") {
            attrs.style += ";width:100%";
          }
        } else {
          attrs.style += val;
        }
      }
    }
    attrs.style = attrs.style.substr(1) || void 0;
  };
  Parser.prototype.onText = function(text) {
    if (!this.pre) {
      let trim2 = "";
      let flag2;
      for (let i = 0, len = text.length; i < len; i++) {
        if (!blankChar[text[i]]) {
          trim2 += text[i];
        } else {
          if (trim2[trim2.length - 1] !== " ") {
            trim2 += " ";
          }
          if (text[i] === "\n" && !flag2) {
            flag2 = true;
          }
        }
      }
      if (trim2 === " ") {
        if (flag2)
          return;
        else {
          const parent = this.stack[this.stack.length - 1];
          if (parent && parent.name[0] === "t")
            return;
        }
      }
      text = trim2;
    }
    const node2 = /* @__PURE__ */ Object.create(null);
    node2.type = "text";
    node2.text = decodeEntity(text);
    if (this.hook(node2)) {
      const siblings = this.stack.length ? this.stack[this.stack.length - 1].children : this.nodes;
      siblings.push(node2);
    }
  };
  function Lexer(handler) {
    this.handler = handler;
  }
  Lexer.prototype.parse = function(content) {
    this.content = content || "";
    this.i = 0;
    this.start = 0;
    this.state = this.text;
    for (let len = this.content.length; this.i !== -1 && this.i < len; ) {
      this.state();
    }
  };
  Lexer.prototype.checkClose = function(method) {
    const selfClose = this.content[this.i] === "/";
    if (this.content[this.i] === ">" || selfClose && this.content[this.i + 1] === ">") {
      if (method) {
        this.handler[method](this.content.substring(this.start, this.i));
      }
      this.i += selfClose ? 2 : 1;
      this.start = this.i;
      this.handler.onOpenTag(selfClose);
      if (this.handler.tagName === "script") {
        this.i = this.content.indexOf("</", this.i);
        if (this.i !== -1) {
          this.i += 2;
          this.start = this.i;
        }
        this.state = this.endTag;
      } else {
        this.state = this.text;
      }
      return true;
    }
    return false;
  };
  Lexer.prototype.text = function() {
    this.i = this.content.indexOf("<", this.i);
    if (this.i === -1) {
      if (this.start < this.content.length) {
        this.handler.onText(this.content.substring(this.start, this.content.length));
      }
      return;
    }
    const c = this.content[this.i + 1];
    if (c >= "a" && c <= "z" || c >= "A" && c <= "Z") {
      if (this.start !== this.i) {
        this.handler.onText(this.content.substring(this.start, this.i));
      }
      this.start = ++this.i;
      this.state = this.tagName;
    } else if (c === "/" || c === "!" || c === "?") {
      if (this.start !== this.i) {
        this.handler.onText(this.content.substring(this.start, this.i));
      }
      const next = this.content[this.i + 2];
      if (c === "/" && (next >= "a" && next <= "z" || next >= "A" && next <= "Z")) {
        this.i += 2;
        this.start = this.i;
        this.state = this.endTag;
        return;
      }
      let end = "-->";
      if (c !== "!" || this.content[this.i + 2] !== "-" || this.content[this.i + 3] !== "-") {
        end = ">";
      }
      this.i = this.content.indexOf(end, this.i);
      if (this.i !== -1) {
        this.i += end.length;
        this.start = this.i;
      }
    } else {
      this.i++;
    }
  };
  Lexer.prototype.tagName = function() {
    if (blankChar[this.content[this.i]]) {
      this.handler.onTagName(this.content.substring(this.start, this.i));
      while (blankChar[this.content[++this.i]])
        ;
      if (this.i < this.content.length && !this.checkClose()) {
        this.start = this.i;
        this.state = this.attrName;
      }
    } else if (!this.checkClose("onTagName")) {
      this.i++;
    }
  };
  Lexer.prototype.attrName = function() {
    let c = this.content[this.i];
    if (blankChar[c] || c === "=") {
      this.handler.onAttrName(this.content.substring(this.start, this.i));
      let needVal = c === "=";
      const len = this.content.length;
      while (++this.i < len) {
        c = this.content[this.i];
        if (!blankChar[c]) {
          if (this.checkClose())
            return;
          if (needVal) {
            this.start = this.i;
            this.state = this.attrVal;
            return;
          }
          if (this.content[this.i] === "=") {
            needVal = true;
          } else {
            this.start = this.i;
            this.state = this.attrName;
            return;
          }
        }
      }
    } else if (!this.checkClose("onAttrName")) {
      this.i++;
    }
  };
  Lexer.prototype.attrVal = function() {
    const c = this.content[this.i];
    const len = this.content.length;
    if (c === '"' || c === "'") {
      this.start = ++this.i;
      this.i = this.content.indexOf(c, this.i);
      if (this.i === -1)
        return;
      this.handler.onAttrVal(this.content.substring(this.start, this.i));
    } else {
      for (; this.i < len; this.i++) {
        if (blankChar[this.content[this.i]]) {
          this.handler.onAttrVal(this.content.substring(this.start, this.i));
          break;
        } else if (this.checkClose("onAttrVal"))
          return;
      }
    }
    while (blankChar[this.content[++this.i]])
      ;
    if (this.i < len && !this.checkClose()) {
      this.start = this.i;
      this.state = this.attrName;
    }
  };
  Lexer.prototype.endTag = function() {
    const c = this.content[this.i];
    if (blankChar[c] || c === ">" || c === "/") {
      this.handler.onCloseTag(this.content.substring(this.start, this.i));
      if (c !== ">") {
        this.i = this.content.indexOf(">", this.i);
        if (this.i === -1)
          return;
      }
      this.start = ++this.i;
      this.state = this.text;
    } else {
      this.i++;
    }
  };
  const plugins = [];
  const _sfc_main$k = {
    name: "u-parse",
    data() {
      return {
        nodes: []
      };
    },
    props: {
      containerStyle: {
        type: String,
        default: ""
      },
      content: {
        type: String,
        default: ""
      },
      copyLink: {
        type: [Boolean, String],
        default: true
      },
      domain: String,
      errorImg: {
        type: String,
        default: ""
      },
      lazyLoad: {
        type: [Boolean, String],
        default: false
      },
      loadingImg: {
        type: String,
        default: ""
      },
      pauseVideo: {
        type: [Boolean, String],
        default: true
      },
      previewImg: {
        type: [Boolean, String],
        default: true
      },
      scrollTable: [Boolean, String],
      selectable: [Boolean, String],
      setTitle: {
        type: [Boolean, String],
        default: true
      },
      showImgMenu: {
        type: [Boolean, String],
        default: true
      },
      tagStyle: Object,
      useAnchor: [Boolean, Number]
    },
    emits: ["load", "ready", "imgTap", "linkTap", "play", "error"],
    components: {
      node
    },
    watch: {
      content(content) {
        this.setContent(content);
      }
    },
    created() {
      this.plugins = [];
      for (let i = plugins.length; i--; ) {
        this.plugins.push(new plugins[i](this));
      }
    },
    mounted() {
      if (this.content && !this.nodes.length) {
        this.setContent(this.content);
      }
    },
    beforeUnmount() {
      this._hook("onDetached");
    },
    methods: {
      /**
       * @description 将锚点跳转的范围限定在一个 scroll-view 内
       * @param {Object} page scroll-view 所在页面的示例
       * @param {String} selector scroll-view 的选择器
       * @param {String} scrollTop scroll-view scroll-top 属性绑定的变量名
       */
      in(page2, selector, scrollTop) {
        if (page2 && selector && scrollTop) {
          this._in = {
            page: page2,
            selector,
            scrollTop
          };
        }
      },
      /**
       * @description 锚点跳转
       * @param {String} id 要跳转的锚点 id
       * @param {Number} offset 跳转位置的偏移量
       * @returns {Promise}
       */
      navigateTo(id, offset) {
        return new Promise((resolve, reject) => {
          if (!this.useAnchor) {
            reject(Error("Anchor is disabled"));
            return;
          }
          offset = offset || parseInt(this.useAnchor) || 0;
          let deep = " ";
          const selector = uni.createSelectorQuery().in(this._in ? this._in.page : this).select((this._in ? this._in.selector : "._root") + (id ? `${deep}#${id}` : "")).boundingClientRect();
          if (this._in) {
            selector.select(this._in.selector).scrollOffset().select(this._in.selector).boundingClientRect();
          } else {
            selector.selectViewport().scrollOffset();
          }
          selector.exec((res) => {
            if (!res[0]) {
              reject(Error("Label not found"));
              return;
            }
            const scrollTop = res[1].scrollTop + res[0].top - (res[2] ? res[2].top : 0) + offset;
            if (this._in) {
              this._in.page[this._in.scrollTop] = scrollTop;
            } else {
              uni.pageScrollTo({
                scrollTop,
                duration: 300
              });
            }
            resolve();
          });
        });
      },
      /**
       * @description 获取文本内容
       * @return {String}
       */
      getText(nodes) {
        let text = "";
        (function traversal(nodes2) {
          for (let i = 0; i < nodes2.length; i++) {
            const node2 = nodes2[i];
            if (node2.type === "text") {
              text += node2.text.replace(/&amp;/g, "&");
            } else if (node2.name === "br") {
              text += "\n";
            } else {
              const isBlock = node2.name === "p" || node2.name === "div" || node2.name === "tr" || node2.name === "li" || node2.name[0] === "h" && node2.name[1] > "0" && node2.name[1] < "7";
              if (isBlock && text && text[text.length - 1] !== "\n") {
                text += "\n";
              }
              if (node2.children) {
                traversal(node2.children);
              }
              if (isBlock && text[text.length - 1] !== "\n") {
                text += "\n";
              } else if (node2.name === "td" || node2.name === "th") {
                text += "	";
              }
            }
          }
        })(nodes || this.nodes);
        return text;
      },
      /**
       * @description 获取内容大小和位置
       * @return {Promise}
       */
      getRect() {
        return new Promise((resolve, reject) => {
          uni.createSelectorQuery().in(this).select("#_root").boundingClientRect().exec((res) => res[0] ? resolve(res[0]) : reject(Error("Root label not found")));
        });
      },
      /**
       * @description 暂停播放媒体
       */
      pauseMedia() {
        for (let i = (this._videos || []).length; i--; ) {
          this._videos[i].pause();
        }
        const command = 'for(var e=document.getElementsByTagName("video"),i=e.length;i--;)e[i].pause()';
        let page2 = this.$parent;
        while (!page2.$scope)
          page2 = page2.$parent;
        page2.$scope.$getAppWebview().evalJS(command);
      },
      /**
       * @description 设置媒体播放速率
       * @param {Number} rate 播放速率
       */
      setPlaybackRate(rate) {
        this.playbackRate = rate;
        for (let i = (this._videos || []).length; i--; ) {
          this._videos[i].playbackRate(rate);
        }
        const command = 'for(var e=document.getElementsByTagName("video"),i=e.length;i--;)e[i].playbackRate=' + rate;
        let page2 = this.$parent;
        while (!page2.$scope)
          page2 = page2.$parent;
        page2.$scope.$getAppWebview().evalJS(command);
      },
      /**
       * @description 设置内容
       * @param {String} content html 内容
       * @param {Boolean} append 是否在尾部追加
       */
      setContent(content, append) {
        if (!append || !this.imgList) {
          this.imgList = [];
        }
        const nodes = new Parser(this).parse(content);
        this.$set(this, "nodes", append ? (this.nodes || []).concat(nodes) : nodes);
        this._videos = [];
        this.$nextTick(() => {
          this._hook("onLoad");
          this.$emit("load");
        });
        if (this.lazyLoad || this.imgList._unloadimgs < this.imgList.length / 2) {
          let height = 0;
          const callback = (rect) => {
            if (!rect || !rect.height)
              rect = {};
            if (rect.height === height) {
              this.$emit("ready", rect);
            } else {
              height = rect.height;
              setTimeout(() => {
                this.getRect().then(callback).catch(callback);
              }, 350);
            }
          };
          this.getRect().then(callback).catch(callback);
        } else {
          if (!this.imgList._unloadimgs) {
            this.getRect().then((rect) => {
              this.$emit("ready", rect);
            }).catch(() => {
              this.$emit("ready", {});
            });
          }
        }
      },
      /**
       * @description 调用插件钩子函数
       */
      _hook(name) {
        for (let i = plugins.length; i--; ) {
          if (this.plugins[i][name]) {
            this.plugins[i][name]();
          }
        }
      }
    }
  };
  function _sfc_render$j(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_node = vue.resolveComponent("node");
    return vue.openBlock(), vue.createElementBlock(
      "view",
      {
        id: "_root",
        class: vue.normalizeClass(($props.selectable ? "_select " : "") + "_root"),
        style: vue.normalizeStyle($props.containerStyle)
      },
      [
        !$data.nodes[0] ? vue.renderSlot(_ctx.$slots, "default", { key: 0 }, void 0, true) : (vue.openBlock(), vue.createBlock(_component_node, {
          key: 1,
          childs: $data.nodes,
          opts: [$props.lazyLoad, $props.loadingImg, $props.errorImg, $props.showImgMenu, $props.selectable],
          name: "span"
        }, null, 8, ["childs", "opts"]))
      ],
      6
      /* CLASS, STYLE */
    );
  }
  const __easycom_0 = /* @__PURE__ */ _export_sfc(_sfc_main$k, [["render", _sfc_render$j], ["__scopeId", "data-v-cd79d006"], ["__file", "C:/Users/25576/Desktop/code/ds-move/uni_modules/uview-plus/components/u-parse/u-parse.vue"]]);
  const _sfc_main$j = {
    __name: "detail",
    setup(__props, { expose: __expose }) {
      __expose();
      const accusationTypeObj = vue.ref({
        0: "危害国家安全罪",
        1: "危害公共安全罪",
        2: "破坏社会主义经济秩序罪",
        3: "侵犯公民人身权利",
        4: "民主权利罪",
        5: "侵犯财产罪",
        6: "妨害社会管理秩序罪",
        7: "危害国防利益罪",
        8: "贪污贿赂罪",
        9: "渎职罪",
        10: "军人违反职责罪",
        11: "一般违法",
        12: "其他",
        13: "旧刑法罪名"
      });
      const detailInfo = vue.ref({});
      onLoad(async (e) => {
        uni.Request.caseAddReadNum({
          caseId: e.id
        });
        const {
          retCode,
          result
        } = await uni.Request.caseDetail({
          caseId: e.id
        });
        if (retCode == "000")
          detailInfo.value = result;
      });
      const __returned__ = { accusationTypeObj, detailInfo, ref: vue.ref, get onLoad() {
        return onLoad;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$i(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_parse = resolveEasycom(vue.resolveDynamicComponent("up-parse"), __easycom_0);
    return vue.openBlock(), vue.createElementBlock("view", { class: "pt-[20px]" }, [
      !$setup.detailInfo.type ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 0 },
        [
          vue.createElementVNode(
            "view",
            { class: "text-center text-[16px] font-bold mb-[15px]" },
            vue.toDisplayString($setup.detailInfo.title),
            1
            /* TEXT */
          ),
          vue.createElementVNode(
            "view",
            { class: "m-[10px]" },
            " 犯罪类型：" + vue.toDisplayString($setup.accusationTypeObj[$setup.detailInfo.accusationType]),
            1
            /* TEXT */
          ),
          vue.createElementVNode(
            "view",
            { class: "m-[10px]" },
            " 发布机关：" + vue.toDisplayString($setup.detailInfo.publishUnitName),
            1
            /* TEXT */
          ),
          vue.createVNode(_component_up_parse, {
            content: $setup.detailInfo.content
          }, null, 8, ["content"])
        ],
        64
        /* STABLE_FRAGMENT */
      )) : (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 1 },
        [
          vue.createElementVNode("video", {
            class: "w-full",
            src: "https://prod-streaming-video-msn-com.akamaized.net/a8c412fa-f696-4ff2-9c76-e8ed9cdffe0f/604a87fc-e7bc-463e-8d56-cde7e661d690.mp4"
          }),
          vue.createElementVNode(
            "view",
            { class: "text-[16px] font-bold m-[10px]" },
            vue.toDisplayString($setup.detailInfo.title),
            1
            /* TEXT */
          ),
          vue.createElementVNode(
            "view",
            { class: "m-[10px]" },
            " 犯罪类型：" + vue.toDisplayString($setup.accusationTypeObj[$setup.detailInfo.accusationType]),
            1
            /* TEXT */
          ),
          vue.createElementVNode(
            "view",
            { class: "m-[10px]" },
            " 发布机关：" + vue.toDisplayString($setup.detailInfo.publishUnitName),
            1
            /* TEXT */
          )
        ],
        64
        /* STABLE_FRAGMENT */
      ))
    ]);
  }
  const PagesUserCaseDetail = /* @__PURE__ */ _export_sfc(_sfc_main$j, [["render", _sfc_render$i], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/user/case/detail.vue"]]);
  const _sfc_main$i = {
    __name: "index",
    setup(__props, { expose: __expose }) {
      __expose();
      const state = vue.reactive({
        list: [],
        pageNum: 1,
        loadStatus: "loadmore"
      });
      const toDetail = (item) => {
        if (item.responseStatus)
          uni.navigateTo({
            url: "/pages/user/learn/result?id=" + item.answerId
          });
        else
          uni.navigateTo({
            url: "/pages/user/learn/answer?id=" + item.answerId
          });
      };
      const getList = async () => {
        state.loadStatus = "loading";
        const {
          retCode,
          result
        } = await uni.Request.answerListPage({
          pageSize: "6",
          pageNumber: state.pageNum
        });
        if (retCode == "000") {
          formatAppLog("log", "at pages/user/learn/index.vue:63", 11, result);
          state.loadStatus = "loadmore";
          if (result && result.records.length) {
            state.list.push(...result.records);
          } else {
            state.loadStatus = "nomore";
          }
          formatAppLog("log", "at pages/user/learn/index.vue:70", state.list);
        }
      };
      const scrolltolower = () => {
        if (state.loadStatus !== "loadmore")
          return;
        state.pageNum += 1;
        getList();
      };
      onLoad(() => {
        getList();
      });
      const __returned__ = { state, toDetail, getList, scrolltolower, reactive: vue.reactive, ref: vue.ref, get onLoad() {
        return onLoad;
      }, get Empty() {
        return Empty;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$h(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_loadmore = resolveEasycom(vue.resolveDynamicComponent("up-loadmore"), __easycom_1$4);
    return vue.openBlock(), vue.createElementBlock("view", { class: "" }, [
      $setup.state.list.length ? (vue.openBlock(), vue.createElementBlock(
        "scroll-view",
        {
          key: 0,
          class: "h-[90vh]",
          "scroll-y": "",
          onScrolltolower: $setup.scrolltolower
        },
        [
          (vue.openBlock(true), vue.createElementBlock(
            vue.Fragment,
            null,
            vue.renderList($setup.state.list, (item, index2) => {
              return vue.openBlock(), vue.createElementBlock("view", {
                class: "m-[2px] p-[10px] bg-white u-border-bottom flex items-center",
                key: item.answerId,
                onClick: ($event) => $setup.toDetail(item)
              }, [
                vue.createElementVNode("view", { class: "flex-1 pr-[10px]" }, [
                  vue.createElementVNode(
                    "view",
                    { class: "u-line-2 mb-[10px] font-bold" },
                    vue.toDisplayString(item.title),
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode(
                    "view",
                    { class: "text-[13px] text-[#999]" },
                    vue.toDisplayString(item.publishUnitName),
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode("view", { class: "text-[13px] text-[#999] flex justify-between" }, [
                    vue.createElementVNode(
                      "view",
                      { class: "" },
                      vue.toDisplayString(item.publishTime),
                      1
                      /* TEXT */
                    ),
                    !item.responseStatus ? (vue.openBlock(), vue.createElementBlock("text", { key: 0 }, "未作答")) : (vue.openBlock(), vue.createElementBlock("text", {
                      key: 1,
                      class: "text-[#0055ff]"
                    }, "已作答 "))
                  ])
                ]),
                vue.createElementVNode("image", {
                  src: _imports_0,
                  mode: "",
                  class: "w-[100px] h-[80px] rounded-[8px]"
                })
              ], 8, ["onClick"]);
            }),
            128
            /* KEYED_FRAGMENT */
          )),
          vue.createVNode(_component_up_loadmore, {
            status: $setup.state.loadStatus
          }, null, 8, ["status"])
        ],
        32
        /* NEED_HYDRATION */
      )) : (vue.openBlock(), vue.createBlock($setup["Empty"], {
        key: 1,
        text: "暂无答题"
      }))
    ]);
  }
  const PagesUserLearnIndex = /* @__PURE__ */ _export_sfc(_sfc_main$i, [["render", _sfc_render$h], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/user/learn/index.vue"]]);
  const _sfc_main$h = {
    __name: "answer",
    setup(__props, { expose: __expose }) {
      __expose();
      const state = vue.reactive({
        selected: [],
        questionList: [],
        answerId: "",
        index: 0,
        total: 0,
        options: {
          1: "A",
          2: "B",
          3: "C",
          4: "D",
          5: "E",
          6: "F",
          7: "G",
          8: "H"
        },
        nextText: vue.computed(() => {
          return `下一题(${state.index + 1}/${state.total})`;
        }),
        onSelect(item) {
          if (!state.questionList[state.index].selected)
            state.questionList[state.index].selected = [];
          const index2 = state.questionList[state.index].selected.findIndex(
            (e) => item.sort == e
          );
          if (index2 > -1)
            state.questionList[state.index].selected.splice(index2, 1);
          else if (currentItem.value.questionType)
            state.questionList[state.index].selected.push(item.sort);
          else
            state.questionList[state.index].selected = [item.sort];
        },
        async onSubmit() {
          let questionAnswerList = state.questionList.map((item) => {
            let answer = item.selected.map((subItem) => state.options[subItem]);
            return {
              questionId: item.questionId,
              myAnswerList: answer
            };
          });
          const {
            retCode,
            result
          } = await uni.Request.saveAnswer({
            answerId: state.answerId,
            questionAnswerList
          });
          if (retCode == "000")
            uni.redirectTo({
              url: "/pages/user/learn/result?id=" + state.answerId
            });
        }
      });
      const currentItem = vue.computed(() => {
        return state.questionList[state.index];
      });
      onLoad(async (e) => {
        state.answerId = e.id;
        const {
          retCode,
          result
        } = await uni.Request.answerDetail({
          answerId: e.id
        });
        if (retCode == "000") {
          state.questionList = result.questionList;
          state.total = result.questionNum;
        }
      });
      const __returned__ = { state, currentItem, computed: vue.computed, reactive: vue.reactive, get onLoad() {
        return onLoad;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$g(_ctx, _cache, $props, $setup, $data, $options) {
    var _a, _b;
    const _component_up_button = resolveEasycom(vue.resolveDynamicComponent("up-button"), __easycom_5$1);
    return vue.openBlock(), vue.createElementBlock("view", { class: "" }, [
      $setup.currentItem.filePath ? (vue.openBlock(), vue.createElementBlock("video", {
        key: 0,
        class: "w-full",
        src: "https://prod-streaming-video-msn-com.akamaized.net/a8c412fa-f696-4ff2-9c76-e8ed9cdffe0f/604a87fc-e7bc-463e-8d56-cde7e661d690.mp4"
      })) : vue.createCommentVNode("v-if", true),
      vue.createElementVNode("view", { class: "p-[16px]" }, [
        vue.createElementVNode("view", { class: "" }, [
          vue.createElementVNode(
            "text",
            { class: "text-[18px] font-bold" },
            vue.toDisplayString($setup.currentItem.questionName),
            1
            /* TEXT */
          ),
          vue.createElementVNode(
            "text",
            { class: "text-[#999]" },
            vue.toDisplayString($setup.currentItem.questionType ? " (多选)" : " (单选)"),
            1
            /* TEXT */
          )
        ]),
        vue.createElementVNode(
          "view",
          { class: "text-[#999] my-[20px]" },
          " 来源：" + vue.toDisplayString($setup.currentItem.source),
          1
          /* TEXT */
        ),
        (vue.openBlock(true), vue.createElementBlock(
          vue.Fragment,
          null,
          vue.renderList($setup.currentItem.optionList, (item) => {
            var _a2;
            return vue.openBlock(), vue.createElementBlock("view", {
              class: vue.normalizeClass(["bg-[#eee] p-[6px] my-[10px] rounded-[8px]", { "bg-blue-400": (_a2 = $setup.currentItem.selected) == null ? void 0 : _a2.includes(item.sort) }]),
              key: item.sort,
              onClick: ($event) => $setup.state.onSelect(item)
            }, vue.toDisplayString($setup.state.options[item.sort] + ". " + item.questionOptionName), 11, ["onClick"]);
          }),
          128
          /* KEYED_FRAGMENT */
        )),
        vue.createElementVNode("view", { class: "flex justify-between mt-[80px] gap-10" }, [
          vue.createVNode(_component_up_button, {
            text: "上一题",
            shape: "circle",
            disabled: $setup.state.index < 1,
            onClick: _cache[0] || (_cache[0] = ($event) => $setup.state.index--)
          }, null, 8, ["disabled"]),
          $setup.state.index == $setup.state.total - 1 ? (vue.openBlock(), vue.createBlock(_component_up_button, {
            key: 0,
            type: "primary",
            text: "完成答题",
            shape: "circle",
            disabled: !((_a = $setup.currentItem.selected) == null ? void 0 : _a.length),
            onClick: $setup.state.onSubmit
          }, null, 8, ["disabled", "onClick"])) : (vue.openBlock(), vue.createBlock(_component_up_button, {
            key: 1,
            text: $setup.state.nextText,
            shape: "circle",
            disabled: !((_b = $setup.currentItem.selected) == null ? void 0 : _b.length),
            onClick: _cache[1] || (_cache[1] = ($event) => $setup.state.index++)
          }, null, 8, ["text", "disabled"]))
        ])
      ])
    ]);
  }
  const PagesUserLearnAnswer = /* @__PURE__ */ _export_sfc(_sfc_main$h, [["render", _sfc_render$g], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/user/learn/answer.vue"]]);
  const _sfc_main$g = {
    __name: "result",
    setup(__props, { expose: __expose }) {
      __expose();
      const state = vue.reactive({
        isSuccess: false,
        answerId: "",
        isMulit: false,
        answer: "B",
        answerIncorrectlyNum: 0,
        questionList: [],
        options: {
          0: "A",
          1: "B",
          2: "C",
          3: "D",
          4: "E",
          5: "F",
          6: "G",
          7: "H"
        }
      });
      const toAnswer = () => {
        uni.navigateTo({
          url: "/pages/user/learn/answer?id=" + state.answerId
        });
      };
      onLoad(async (e) => {
        state.answerId = e.id;
        const {
          retCode,
          result
        } = await uni.Request.getAnswerDetail({
          answerId: e.id
        });
        if (retCode == "000") {
          state.questionList = result.myAnswerDetailList;
          state.answerIncorrectlyNum = result.answerIncorrectlyNum;
        }
      });
      const __returned__ = { state, toAnswer, reactive: vue.reactive, get onLoad() {
        return onLoad;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$f(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock("view", { class: "flex flex-col items-center p-[16px]" }, [
      vue.createElementVNode("image", {
        src: _imports_0$1,
        mode: "",
        class: "w-[100px] h-[100px] mt-[40px]"
      }),
      !$setup.state.answerIncorrectlyNum ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 0,
        class: "text-[18px] font-bold my-[30px]"
      }, " 恭喜你，所有的题目都答对了！继续保持优秀的表现！ ")) : (vue.openBlock(), vue.createElementBlock(
        "view",
        {
          key: 1,
          class: "text-[18px] font-bold my-[30px]"
        },
        " 很遗憾，有" + vue.toDisplayString($setup.state.answerIncorrectlyNum) + "道题答案错误，请再接再厉！ ",
        1
        /* TEXT */
      )),
      vue.createElementVNode("view", {
        class: "text-[#00aaff]",
        onClick: $setup.toAnswer
      }, " 重新答题 "),
      $setup.state.answerIncorrectlyNum ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 2,
        class: "w-full mt-[40px]"
      }, [
        vue.createElementVNode("view", { class: "text-[18px] font-bold" }, " 答题详情 "),
        (vue.openBlock(true), vue.createElementBlock(
          vue.Fragment,
          null,
          vue.renderList($setup.state.questionList, (item) => {
            return vue.openBlock(), vue.createElementBlock("view", {
              class: "p-[6px] my-[20px]",
              key: item
            }, [
              vue.createElementVNode("view", { class: "" }, [
                vue.createElementVNode(
                  "text",
                  { class: "text-[18px] font-bold" },
                  vue.toDisplayString(item.questionName),
                  1
                  /* TEXT */
                ),
                vue.createElementVNode(
                  "text",
                  { class: "text-[#999]" },
                  vue.toDisplayString(item.questionType ? " (多选)" : " (单选)"),
                  1
                  /* TEXT */
                )
              ]),
              vue.createElementVNode(
                "view",
                { class: "text-[#999] my-[20px]" },
                " 来源：" + vue.toDisplayString(item.source),
                1
                /* TEXT */
              ),
              (vue.openBlock(true), vue.createElementBlock(
                vue.Fragment,
                null,
                vue.renderList(item.optionList, (subItem, subIndex) => {
                  return vue.openBlock(), vue.createElementBlock(
                    "view",
                    {
                      class: vue.normalizeClass(["bg-[#eee] p-[6px] my-[10px] rounded-[8px]", { "bg-blue-400": item.myAnswerList.includes($setup.state.options[subIndex]) }]),
                      key: item.value
                    },
                    vue.toDisplayString($setup.state.options[subIndex] + ". " + subItem),
                    3
                    /* TEXT, CLASS */
                  );
                }),
                128
                /* KEYED_FRAGMENT */
              )),
              vue.createElementVNode(
                "view",
                { class: "font-bold py-[10px]" },
                " 正确答案：" + vue.toDisplayString(item.questionAnswerList.join("")),
                1
                /* TEXT */
              ),
              vue.createElementVNode(
                "view",
                { class: "font-bold" },
                " 我的答案：" + vue.toDisplayString(item.myAnswerList.join("")),
                1
                /* TEXT */
              ),
              vue.createElementVNode("view", { class: "text-[#999] my-[10px]" }, " 答案解析 "),
              vue.createElementVNode(
                "view",
                { class: "text-[#999] p-[8px] bg-[#eee] rounded-[4px] text-[13px]" },
                vue.toDisplayString(item.analysis),
                1
                /* TEXT */
              )
            ]);
          }),
          128
          /* KEYED_FRAGMENT */
        ))
      ])) : vue.createCommentVNode("v-if", true)
    ]);
  }
  const PagesUserLearnResult = /* @__PURE__ */ _export_sfc(_sfc_main$g, [["render", _sfc_render$f], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/user/learn/result.vue"]]);
  const _sfc_main$f = {
    __name: "index",
    setup(__props, { expose: __expose }) {
      __expose();
      const state = vue.reactive({
        list: [],
        pageNum: 1,
        loadStatus: "loadmore"
      });
      const toDetail = (id) => {
        uni.navigateTo({
          url: "/pages/user/law/detail?id=" + id
        });
      };
      const getList = async () => {
        state.loadStatus = "loading";
        const {
          retCode,
          result
        } = await uni.Request.lawListPage({
          pageSize: "6",
          pageNumber: state.pageNum
        });
        if (retCode == "000") {
          formatAppLog("log", "at pages/user/law/index.vue:59", 11, result);
          state.loadStatus = "loadmore";
          if (result && result.records.length) {
            state.list.push(...result.records);
          } else {
            state.loadStatus = "nomore";
          }
          formatAppLog("log", "at pages/user/law/index.vue:66", state.list);
        }
      };
      const scrolltolower = () => {
        if (state.loadStatus !== "loadmore")
          return;
        state.pageNum += 1;
        getList();
      };
      onLoad(() => {
        getList();
      });
      const __returned__ = { state, toDetail, getList, scrolltolower, reactive: vue.reactive, ref: vue.ref, get onLoad() {
        return onLoad;
      }, get Empty() {
        return Empty;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$e(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_loadmore = resolveEasycom(vue.resolveDynamicComponent("up-loadmore"), __easycom_1$4);
    return vue.openBlock(), vue.createElementBlock("view", { class: "" }, [
      $setup.state.list.length ? (vue.openBlock(), vue.createElementBlock(
        "scroll-view",
        {
          key: 0,
          class: "h-[90vh]",
          "scroll-y": "",
          onScrolltolower: $setup.scrolltolower
        },
        [
          (vue.openBlock(true), vue.createElementBlock(
            vue.Fragment,
            null,
            vue.renderList($setup.state.list, (item) => {
              return vue.openBlock(), vue.createElementBlock("view", {
                class: "m-[2px] bg-white p-[10px] u-border-bottom flex items-center",
                key: item,
                onClick: ($event) => $setup.toDetail(item.lawId)
              }, [
                vue.createElementVNode("view", { class: "flex-1 pr-[10px]" }, [
                  vue.createElementVNode(
                    "view",
                    { class: "u-line-2 mb-[10px] font-bold" },
                    vue.toDisplayString(item.title),
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode(
                    "view",
                    { class: "text-[13px] text-[#999]" },
                    vue.toDisplayString(item.publishUnitName),
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode("view", { class: "text-[13px] text-[#999] flex justify-between" }, [
                    vue.createElementVNode(
                      "view",
                      { class: "" },
                      vue.toDisplayString(item.publishTime),
                      1
                      /* TEXT */
                    ),
                    vue.createElementVNode(
                      "view",
                      { class: "" },
                      " 阅读" + vue.toDisplayString(item.readNum),
                      1
                      /* TEXT */
                    )
                  ])
                ]),
                vue.createElementVNode("image", {
                  src: _imports_0,
                  mode: "",
                  class: "w-[100px] h-[80px] rounded-[8px]"
                })
              ], 8, ["onClick"]);
            }),
            128
            /* KEYED_FRAGMENT */
          )),
          vue.createVNode(_component_up_loadmore, {
            status: $setup.state.loadStatus
          }, null, 8, ["status"])
        ],
        32
        /* NEED_HYDRATION */
      )) : (vue.openBlock(), vue.createBlock($setup["Empty"], {
        key: 1,
        text: "暂无法律法规"
      }))
    ]);
  }
  const PagesUserLawIndex = /* @__PURE__ */ _export_sfc(_sfc_main$f, [["render", _sfc_render$e], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/user/law/index.vue"]]);
  const _sfc_main$e = {
    __name: "detail",
    setup(__props, { expose: __expose }) {
      __expose();
      const detailInfo = vue.ref({});
      onLoad(async (e) => {
        uni.Request.lawAddReadNum({
          lawId: e.id
        });
        const {
          retCode,
          result
        } = await uni.Request.lawDetail({
          lawId: e.id
        });
        if (retCode == "000")
          detailInfo.value = result;
      });
      const __returned__ = { detailInfo, ref: vue.ref, get onLoad() {
        return onLoad;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$d(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_parse = resolveEasycom(vue.resolveDynamicComponent("up-parse"), __easycom_0);
    return vue.openBlock(), vue.createElementBlock("view", { class: "pt-[20px]" }, [
      !$setup.detailInfo.type ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 0 },
        [
          vue.createElementVNode(
            "view",
            { class: "text-center text-[16px] font-bold mb-[15px]" },
            vue.toDisplayString($setup.detailInfo.title),
            1
            /* TEXT */
          ),
          vue.createElementVNode(
            "view",
            { class: "m-[10px]" },
            " 发布作者：" + vue.toDisplayString($setup.detailInfo.publishUnitName),
            1
            /* TEXT */
          ),
          vue.createVNode(_component_up_parse, {
            content: $setup.detailInfo.content
          }, null, 8, ["content"])
        ],
        64
        /* STABLE_FRAGMENT */
      )) : (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 1 },
        [
          vue.createElementVNode("video", {
            class: "w-full",
            src: "https://prod-streaming-video-msn-com.akamaized.net/a8c412fa-f696-4ff2-9c76-e8ed9cdffe0f/604a87fc-e7bc-463e-8d56-cde7e661d690.mp4"
          }),
          vue.createElementVNode(
            "view",
            { class: "text-[16px] font-bold m-[10px]" },
            vue.toDisplayString($setup.detailInfo.title),
            1
            /* TEXT */
          ),
          vue.createElementVNode(
            "view",
            { class: "m-[10px]" },
            " 发布作者：" + vue.toDisplayString($setup.detailInfo.publishUnitName),
            1
            /* TEXT */
          )
        ],
        64
        /* STABLE_FRAGMENT */
      ))
    ]);
  }
  const PagesUserLawDetail = /* @__PURE__ */ _export_sfc(_sfc_main$e, [["render", _sfc_render$d], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/user/law/detail.vue"]]);
  const _sfc_main$d = {
    __name: "index",
    setup(__props, { expose: __expose }) {
      __expose();
      const state = vue.reactive({
        list: [],
        pageNum: 1,
        loadStatus: "loadmore",
        colorObj: {
          "0": "#ffaa00",
          "1": "#0055ff",
          "2": "#f00"
        },
        bgcolorObj: {
          "0": "rgb(254,238,177)",
          "1": "rgb(217,234,250)",
          "2": "rgb(247,163,163)"
        },
        statusObj: {
          "0": "进行中",
          "1": "已完成",
          "2": "未完成"
        }
      });
      const toDetail = (id) => {
        uni.navigateTo({
          url: "/pages/user/activity/detail?id=" + id
        });
      };
      const getList = async () => {
        state.loadStatus = "loading";
        const {
          retCode,
          result
        } = await uni.Request.taskListPage({
          pageSize: "6",
          pageNumber: state.pageNum
        });
        if (retCode == "000") {
          formatAppLog("log", "at pages/user/activity/index.vue:77", 11, result);
          state.loadStatus = "loadmore";
          if (result && result.records.length) {
            state.list.push(...result.records);
          } else {
            state.loadStatus = "nomore";
          }
          formatAppLog("log", "at pages/user/activity/index.vue:84", state.list);
        }
      };
      const scrolltolower = () => {
        if (state.loadStatus !== "loadmore")
          return;
        state.pageNum += 1;
        getList();
      };
      onLoad(() => {
        getList();
      });
      const __returned__ = { state, toDetail, getList, scrolltolower, reactive: vue.reactive, ref: vue.ref, get onLoad() {
        return onLoad;
      }, get Empty() {
        return Empty;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$c(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_loadmore = resolveEasycom(vue.resolveDynamicComponent("up-loadmore"), __easycom_1$4);
    return vue.openBlock(), vue.createElementBlock("view", { class: "" }, [
      $setup.state.list.length ? (vue.openBlock(), vue.createElementBlock(
        "scroll-view",
        {
          key: 0,
          class: "h-[90vh]",
          "scroll-y": "",
          onScrolltolower: $setup.scrolltolower
        },
        [
          (vue.openBlock(true), vue.createElementBlock(
            vue.Fragment,
            null,
            vue.renderList($setup.state.list, (item) => {
              return vue.openBlock(), vue.createElementBlock("view", {
                class: "relative text-[#666] bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px]",
                key: item,
                onClick: ($event) => $setup.toDetail(item.taskId)
              }, [
                vue.createElementVNode(
                  "view",
                  {
                    class: "absolute right-0 top-0 px-[10px] py-[4px] rounded-[4px]",
                    style: vue.normalizeStyle({ color: $setup.state.colorObj[item.taskCompleteResult], background: $setup.state.bgcolorObj[item.taskCompleteResult] })
                  },
                  vue.toDisplayString($setup.state.statusObj[item.taskCompleteResult]),
                  5
                  /* TEXT, STYLE */
                ),
                vue.createElementVNode(
                  "view",
                  { class: "font-bold text-[18px] text-[#333]" },
                  vue.toDisplayString(item.title),
                  1
                  /* TEXT */
                ),
                vue.createElementVNode(
                  "view",
                  { class: "my-[10px]" },
                  vue.toDisplayString(item.publishTime),
                  1
                  /* TEXT */
                ),
                vue.createElementVNode(
                  "view",
                  { class: "my-[5px]" },
                  " 发布人：" + vue.toDisplayString(item.publishName) + " (" + vue.toDisplayString(item.job ? "检察官" : "民警") + ") ",
                  1
                  /* TEXT */
                ),
                vue.createElementVNode(
                  "view",
                  { class: "my-[5px]" },
                  " 截止时间：" + vue.toDisplayString(item.deadline),
                  1
                  /* TEXT */
                ),
                vue.createElementVNode("view", { class: "" }, [
                  vue.createTextVNode(" 激励分额："),
                  vue.createElementVNode(
                    "text",
                    { class: "bg-blue-600 text-white rounded-[4px] py-[2px] px-[4px]" },
                    vue.toDisplayString(item.score) + "分",
                    1
                    /* TEXT */
                  )
                ])
              ], 8, ["onClick"]);
            }),
            128
            /* KEYED_FRAGMENT */
          )),
          vue.createVNode(_component_up_loadmore, {
            status: $setup.state.loadStatus
          }, null, 8, ["status"])
        ],
        32
        /* NEED_HYDRATION */
      )) : (vue.openBlock(), vue.createBlock($setup["Empty"], {
        key: 1,
        text: "暂无活动任务"
      }))
    ]);
  }
  const PagesUserActivityIndex = /* @__PURE__ */ _export_sfc(_sfc_main$d, [["render", _sfc_render$c], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/user/activity/index.vue"]]);
  const _sfc_main$c = {
    __name: "detail",
    setup(__props, { expose: __expose }) {
      __expose();
      const userStore = useUserStore();
      const detailInfo = vue.ref({
        fileList: [{
          url: "https://img-s-msn-com.akamaized.net/tenant/amp/entityid/AAOEcdM.img"
        }, {
          url: "https://img-s-msn-com.akamaized.net/tenant/amp/entityid/AAOEcdM.img"
        }]
      });
      const taskId = vue.ref("");
      const toFinish = () => {
        uni.navigateTo({
          url: "/pages/user/activity/finish?id=" + taskId.value
        });
      };
      onLoad((e) => {
        taskId.value = e.id;
      });
      onShow(async () => {
        let api = {
          "3": uni.Request.chargeTaskDetail,
          "5": uni.Request.taskDetail
        };
        const {
          retCode,
          result
        } = await api[userStore.userInfo.type]({
          taskId: taskId.value
        });
        if (retCode == "000")
          detailInfo.value = result;
      });
      const __returned__ = { userStore, detailInfo, taskId, toFinish, get Description() {
        return Description;
      }, reactive: vue.reactive, ref: vue.ref, get onLoad() {
        return onLoad;
      }, get onShow() {
        return onShow;
      }, get useUserStore() {
        return useUserStore;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$b(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_line = resolveEasycom(vue.resolveDynamicComponent("u-line"), __easycom_0$7);
    const _component_up_upload = resolveEasycom(vue.resolveDynamicComponent("up-upload"), __easycom_1$2);
    const _component_up_icon = resolveEasycom(vue.resolveDynamicComponent("up-icon"), __easycom_1$b);
    const _component_up_collapse_item = resolveEasycom(vue.resolveDynamicComponent("up-collapse-item"), __easycom_3);
    const _component_up_collapse = resolveEasycom(vue.resolveDynamicComponent("up-collapse"), __easycom_4);
    const _component_up_button = resolveEasycom(vue.resolveDynamicComponent("up-button"), __easycom_5$1);
    return vue.openBlock(), vue.createElementBlock("view", { class: "p-[16px] bg-white relative" }, [
      vue.createElementVNode("view", { class: "pb-[50px]" }, [
        vue.createVNode($setup["Description"], {
          label: "标题",
          value: $setup.detailInfo.title
        }, null, 8, ["value"]),
        vue.createVNode($setup["Description"], {
          label: "任务详情",
          value: $setup.detailInfo.taskDetail
        }, null, 8, ["value"]),
        vue.createVNode($setup["Description"], {
          label: "接收人",
          value: $setup.detailInfo.receiveName
        }, null, 8, ["value"]),
        vue.createVNode($setup["Description"], {
          label: "截止时间",
          value: $setup.detailInfo.deadline
        }, null, 8, ["value"]),
        vue.createVNode($setup["Description"], {
          label: "激励分值",
          value: $setup.detailInfo.score
        }, null, 8, ["value"]),
        vue.createVNode(_component_u_line),
        vue.createElementVNode("view", { class: "text-[18px] font-bold my-[20px]" }, " 完成情况 "),
        vue.createVNode(_component_up_collapse, { border: false }, {
          default: vue.withCtx(() => [
            (vue.openBlock(true), vue.createElementBlock(
              vue.Fragment,
              null,
              vue.renderList($setup.detailInfo.taskCompletionRespList, (subItem) => {
                return vue.openBlock(), vue.createBlock(
                  _component_up_collapse_item,
                  {
                    border: false,
                    key: subItem
                  },
                  {
                    icon: vue.withCtx(() => [
                      vue.createElementVNode("image", {
                        src: _imports_0$1,
                        mode: "",
                        class: "w-[50px] h-[50px] rounded-[6px]"
                      })
                    ]),
                    title: vue.withCtx(() => [
                      vue.createElementVNode("view", { class: "flex flex-col justify-between gap-20 text-[13px] text-[#999]" }, [
                        vue.createElementVNode("view", { class: "" }, [
                          vue.createElementVNode(
                            "text",
                            { class: "text-[16px] font-bold text-[#333]" },
                            vue.toDisplayString(subItem.completeName),
                            1
                            /* TEXT */
                          ),
                          vue.createTextVNode(
                            " (" + vue.toDisplayString(subItem.accusationTypeStr) + ") ",
                            1
                            /* TEXT */
                          )
                        ]),
                        vue.createElementVNode(
                          "view",
                          { class: "" },
                          vue.toDisplayString(subItem.completeTime),
                          1
                          /* TEXT */
                        )
                      ])
                    ]),
                    value: vue.withCtx(() => [
                      vue.createElementVNode("text", { class: "text-[13px] text-[#999]" }, "折叠")
                    ]),
                    default: vue.withCtx(() => [
                      vue.createElementVNode("view", { class: "" }, [
                        vue.createElementVNode(
                          "view",
                          { class: "" },
                          vue.toDisplayString(subItem.remark),
                          1
                          /* TEXT */
                        ),
                        vue.createElementVNode("view", { class: "my-[10px]" }, " pdf "),
                        vue.createVNode(_component_up_upload, {
                          fileList: $setup.detailInfo.fileList,
                          name: "1",
                          deletable: false,
                          maxCount: 3
                        }, {
                          default: vue.withCtx(() => [
                            vue.createElementVNode("view", { class: "" })
                          ]),
                          _: 1
                          /* STABLE */
                        }, 8, ["fileList"]),
                        subItem.address ? (vue.openBlock(), vue.createElementBlock("view", {
                          key: 0,
                          class: "text-[13px] text-[#999] flex gap-10"
                        }, [
                          vue.createVNode(_component_up_icon, { name: "map-fill" }),
                          vue.createElementVNode(
                            "text",
                            null,
                            vue.toDisplayString(subItem.address),
                            1
                            /* TEXT */
                          )
                        ])) : vue.createCommentVNode("v-if", true)
                      ])
                    ]),
                    _: 2
                    /* DYNAMIC */
                  },
                  1024
                  /* DYNAMIC_SLOTS */
                );
              }),
              128
              /* KEYED_FRAGMENT */
            ))
          ]),
          _: 1
          /* STABLE */
        })
      ]),
      $setup.userStore.userInfo.type == "5" ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 0,
        class: "fixed bottom-0 w-[90%]"
      }, [
        vue.createVNode(_component_up_button, {
          type: "primary",
          text: "填写完成情况",
          shape: "square",
          onClick: $setup.toFinish
        })
      ])) : vue.createCommentVNode("v-if", true)
    ]);
  }
  const PagesUserActivityDetail = /* @__PURE__ */ _export_sfc(_sfc_main$c, [["render", _sfc_render$b], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/user/activity/detail.vue"]]);
  const _sfc_main$b = {
    __name: "finish",
    setup(__props, { expose: __expose }) {
      __expose();
      const formRef = vue.ref("");
      const form = vue.reactive({
        taskId: "",
        remark: "",
        address: "",
        positionX: "",
        positionY: "",
        picList: [],
        pList: [],
        fileList: []
      });
      const rules2 = vue.ref({
        remark: [{
          type: "string",
          required: true,
          message: "请输入完成情况描述",
          trigger: ["blur", "change"]
        }],
        picList: [{
          type: "array",
          required: true,
          message: "请选择图片",
          trigger: ["blur", "change"]
        }]
      });
      const toMap = () => {
        uni.navigateTo({
          url: "/pages/map/search"
        });
      };
      const onSubmit = async () => {
        formatAppLog("log", "at pages/user/activity/finish.vue:69", form);
        const vaild = await formRef.value.validate();
        if (vaild) {
          form.picList.forEach((item) => {
            form.fileList.push({
              fileType: 0,
              filePath: item
            });
          });
          const {
            retCode,
            retMessage
          } = await uni.Request.completeTask(form);
          if (retCode == "000") {
            uni.showToast({
              icon: "none",
              title: retMessage
            });
            uni.navigateBack();
          }
        }
      };
      onLoad((e) => {
        form.taskId = e.id;
      });
      onShow(() => {
        eventBus.on("selectArea", (res) => {
          form.address = res.province + res.city + res.district + res.name;
          let lon = res.location.split(",");
          form.positionX = lon[0];
          form.positionY = lon[1];
        });
      });
      const __returned__ = { formRef, form, rules: rules2, toMap, onSubmit, reactive: vue.reactive, ref: vue.ref, get onLoad() {
        return onLoad;
      }, get onShow() {
        return onShow;
      }, get eventBus() {
        return eventBus;
      }, get Upload() {
        return Upload;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$a(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_textarea = resolveEasycom(vue.resolveDynamicComponent("up-textarea"), __easycom_2);
    const _component_up_form_item = resolveEasycom(vue.resolveDynamicComponent("up-form-item"), __easycom_1$5);
    const _component_up_input = resolveEasycom(vue.resolveDynamicComponent("up-input"), __easycom_0$4);
    const _component_up_form = resolveEasycom(vue.resolveDynamicComponent("up-form"), __easycom_4$2);
    const _component_up_button = resolveEasycom(vue.resolveDynamicComponent("up-button"), __easycom_5$1);
    return vue.openBlock(), vue.createElementBlock("view", { class: "p-[16px] bg-white" }, [
      vue.createVNode(_component_up_form, {
        model: $setup.form,
        rules: $setup.rules,
        ref: "formRef",
        labelPosition: "top",
        labelWidth: "200"
      }, {
        default: vue.withCtx(() => [
          vue.createVNode(_component_up_form_item, {
            label: "完成情况描述",
            prop: "remark",
            borderBottom: "",
            required: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode(_component_up_textarea, {
                modelValue: $setup.form.remark,
                "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.form.remark = $event),
                placeholder: "请输入完成情况描述",
                count: "",
                maxlength: "200"
              }, null, 8, ["modelValue"])
            ]),
            _: 1
            /* STABLE */
          }),
          vue.createVNode(_component_up_form_item, {
            label: "附件",
            prop: "pList",
            borderBottom: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode($setup["Upload"], {
                type: 0,
                pathType: 2
              })
            ]),
            _: 1
            /* STABLE */
          }),
          vue.createVNode(_component_up_form_item, {
            label: "图片(仅支持jpg,jpeg,png)",
            prop: "picList",
            borderBottom: "",
            required: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode($setup["Upload"], {
                value: $setup.form.picList,
                "onUpdate:value": _cache[1] || (_cache[1] = ($event) => $setup.form.picList = $event),
                max: 6,
                pathType: 3
              }, null, 8, ["value"])
            ]),
            _: 1
            /* STABLE */
          }),
          vue.createVNode(_component_up_form_item, {
            label: "位置地点",
            prop: "address",
            borderBottom: ""
          }, {
            default: vue.withCtx(() => [
              vue.createElementVNode("view", {
                class: "flex-1",
                onClick: $setup.toMap
              }, [
                vue.createVNode(_component_up_input, {
                  modelValue: $setup.form.address,
                  "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => $setup.form.address = $event),
                  border: "bottom",
                  readonly: "",
                  placeholder: "请选择省市区",
                  suffixIcon: "map-fill",
                  style: { "pointer-events": "none" }
                }, null, 8, ["modelValue"])
              ])
            ]),
            _: 1
            /* STABLE */
          })
        ]),
        _: 1
        /* STABLE */
      }, 8, ["model", "rules"]),
      vue.createElementVNode("view", { class: "mt-[60px] w-full" }, [
        vue.createVNode(_component_up_button, {
          type: "primary",
          text: "发送",
          shape: "square",
          onClick: $setup.onSubmit
        })
      ])
    ]);
  }
  const PagesUserActivityFinish = /* @__PURE__ */ _export_sfc(_sfc_main$b, [["render", _sfc_render$a], ["__scopeId", "data-v-e7af5f6b"], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/user/activity/finish.vue"]]);
  const _sfc_main$a = {
    __name: "index",
    setup(__props, { expose: __expose }) {
      __expose();
      const userStore = useUserStore();
      const state = vue.reactive({
        list: [],
        pageNum: 1,
        total: 0,
        accountId: "",
        loadStatus: "loadmore"
      });
      const back = () => {
        uni.navigateBack({
          delta: 1
        });
      };
      const toApply = (item) => {
        let event = item.alarmTime + item.remark;
        uni.navigateTo({
          url: `/pages/user/trace/apply?id=${item.alarmRecordId}&event=${event}`
        });
      };
      const toRecord = () => {
        uni.navigateTo({
          url: "/pages/admin/appeal/index"
        });
      };
      const getList = async () => {
        state.loadStatus = "loading";
        const {
          retCode,
          result
        } = await uni.Request.alarmListPage({
          pageSize: "6",
          accountId: state.accountId,
          pageNumber: state.pageNum
        });
        if (retCode == "000") {
          state.loadStatus = "loadmore";
          if (result && result.records.length) {
            state.list.push(...result.records);
          } else {
            state.loadStatus = "nomore";
          }
        }
      };
      const scrolltolower = () => {
        if (state.loadStatus !== "loadmore")
          return;
        state.pageNum += 1;
        getList();
      };
      onLoad(async (e) => {
        if (userStore.userInfo.type == "3") {
          await uni.Request.getLatestPosition({
            accountId: state.accountId
          });
          if (retCode == "000")
            ;
        }
        state.accountId = e.id;
        const {
          retCode,
          result
        } = await uni.Request.countAlarmNumber({
          accountId: state.accountId
        });
        if (retCode == "000") {
          state.total = result;
        }
        getList();
        if (userStore.userInfo.type == "3")
          uni.setNavigationBarTitle({
            title: "定位追踪"
          });
      });
      const __returned__ = { userStore, state, back, toApply, toRecord, getList, scrolltolower, reactive: vue.reactive, ref: vue.ref, get onLoad() {
        return onLoad;
      }, get Map() {
        return PagesMapIndex;
      }, get useUserStore() {
        return useUserStore;
      }, get Empty() {
        return Empty;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$9(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    const _component_up_loadmore = resolveEasycom(vue.resolveDynamicComponent("up-loadmore"), __easycom_1$4);
    return vue.openBlock(), vue.createElementBlock("view", { class: "" }, [
      vue.createCommentVNode(' <up-navbar title="我的轨迹" placeholder>\r\n				<template #left>\r\n					<view class="u-nav-slot flex">\r\n						<up-icon name="arrow-left" size="19" @click="back"></up-icon>\r\n					</view>\r\n				</template>\r\n				<template #right>\r\n					<view class="text-[#55aaff]" @click="toRecord">\r\n						申诉记录\r\n					</view>\r\n				</template>\r\n			</up-navbar> '),
      vue.createElementVNode("view", { class: "h-[50vh] overflow-hidden" }, [
        vue.createVNode($setup["Map"])
      ]),
      vue.createElementVNode("view", { class: "" }, [
        vue.createElementVNode("view", { class: "text-center my-[10px]" }, [
          vue.createElementVNode(
            "text",
            { class: "font-bold text-[18px]" },
            " 报警记录(" + vue.toDisplayString($setup.state.total) + ") ",
            1
            /* TEXT */
          ),
          $setup.userStore.userInfo.type == "5" ? (vue.openBlock(), vue.createElementBlock("text", {
            key: 0,
            class: "text-[#55aaff] absolute right-[16px]",
            onClick: $setup.toRecord
          }, " 申诉记录 ")) : vue.createCommentVNode("v-if", true)
        ]),
        $setup.state.list.length ? (vue.openBlock(), vue.createElementBlock(
          "scroll-view",
          {
            key: 0,
            class: "h-[45vh]",
            "scroll-y": "",
            onScrolltolower: $setup.scrolltolower
          },
          [
            (vue.openBlock(true), vue.createElementBlock(
              vue.Fragment,
              null,
              vue.renderList($setup.state.list, (item) => {
                return vue.openBlock(), vue.createElementBlock("view", {
                  class: "p-[15px] m-[2px]",
                  key: item,
                  onClick: ($event) => $setup.toApply(item)
                }, [
                  vue.createElementVNode(
                    "view",
                    { class: "mb-[10px]" },
                    vue.toDisplayString(item.alarmTime),
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode("view", { class: "flex justify-between" }, [
                    vue.createElementVNode("view", { class: "flex" }, [
                      vue.createVNode(_component_u_icon, {
                        name: "map-fill",
                        color: "blue"
                      }),
                      vue.createElementVNode(
                        "text",
                        { class: "" },
                        vue.toDisplayString(item.address),
                        1
                        /* TEXT */
                      )
                    ]),
                    vue.createElementVNode(
                      "view",
                      { class: "text-[#f00] bg-[#FFF5F4] rounded-[4px] p-[2px]" },
                      vue.toDisplayString(item.remark),
                      1
                      /* TEXT */
                    )
                  ])
                ], 8, ["onClick"]);
              }),
              128
              /* KEYED_FRAGMENT */
            )),
            vue.createVNode(_component_up_loadmore, {
              status: $setup.state.loadStatus
            }, null, 8, ["status"])
          ],
          32
          /* NEED_HYDRATION */
        )) : (vue.openBlock(), vue.createBlock($setup["Empty"], {
          key: 1,
          text: "暂无告警记录"
        }))
      ])
    ]);
  }
  const PagesUserTraceIndex = /* @__PURE__ */ _export_sfc(_sfc_main$a, [["render", _sfc_render$9], ["__scopeId", "data-v-b4feb758"], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/user/trace/index.vue"]]);
  const _sfc_main$9 = {
    __name: "apply",
    setup(__props, { expose: __expose }) {
      __expose();
      const formRef = vue.ref("");
      const form = vue.reactive({
        appealEvent: "",
        alarmRecordId: "",
        auditName: "",
        auditId: "",
        filePathList: []
      });
      const rules2 = vue.ref({
        appealReason: [{
          type: "string",
          required: true,
          message: "请输入申诉原因",
          trigger: ["blur", "change"]
        }],
        auditName: [{
          type: "string",
          required: true,
          message: "请选择审批人",
          trigger: ["blur", "change"]
        }]
      });
      const onSubmit = async () => {
        const vaild = await formRef.value.validate();
        if (vaild) {
          const {
            retCode,
            retMessage
          } = await uni.Request.saveAppeal(form);
          if (retCode == "000") {
            uni.showToast({
              icon: "none",
              title: retMessage
            });
            uni.navigateBack();
          }
        }
      };
      onLoad(async (e) => {
        form.appealEvent = e.event;
        form.alarmRecordId = e.id;
        const {
          retCode,
          result
        } = await uni.Request.getPoliceInfo();
        if (retCode == "000") {
          form.auditName = result.approvalName;
          form.auditId = result.approvalAccountId;
        }
      });
      const __returned__ = { formRef, form, rules: rules2, onSubmit, reactive: vue.reactive, ref: vue.ref, get onLoad() {
        return onLoad;
      }, get Upload() {
        return Upload;
      }, get Description() {
        return Description;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$8(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_textarea = resolveEasycom(vue.resolveDynamicComponent("up-textarea"), __easycom_2);
    const _component_up_form_item = resolveEasycom(vue.resolveDynamicComponent("up-form-item"), __easycom_1$5);
    const _component_up_form = resolveEasycom(vue.resolveDynamicComponent("up-form"), __easycom_4$2);
    const _component_up_button = resolveEasycom(vue.resolveDynamicComponent("up-button"), __easycom_5$1);
    return vue.openBlock(), vue.createElementBlock("view", { class: "p-[16px] bg-white" }, [
      vue.createVNode($setup["Description"], {
        label: "申诉事件",
        value: $setup.form.appealEvent
      }, null, 8, ["value"]),
      vue.createVNode(_component_up_form, {
        model: $setup.form,
        rules: $setup.rules,
        ref: "formRef",
        labelPosition: "top",
        labelWidth: "200"
      }, {
        default: vue.withCtx(() => [
          vue.createVNode(_component_up_form_item, {
            label: "申诉原因",
            prop: "appealReason",
            borderBottom: "",
            required: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode(_component_up_textarea, {
                modelValue: $setup.form.appealReason,
                "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.form.appealReason = $event),
                placeholder: "请输入申诉原因",
                count: "",
                maxlength: "200"
              }, null, 8, ["modelValue"])
            ]),
            _: 1
            /* STABLE */
          }),
          vue.createVNode(_component_up_form_item, {
            label: "图片",
            prop: "pic",
            borderBottom: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode($setup["Upload"], {
                value: $setup.form.filePathList,
                "onUpdate:value": _cache[1] || (_cache[1] = ($event) => $setup.form.filePathList = $event),
                max: 6,
                pathType: 4
              }, null, 8, ["value"])
            ]),
            _: 1
            /* STABLE */
          }),
          vue.createVNode(_component_up_form_item, {
            label: "审批人",
            prop: "auditName",
            borderBottom: "",
            required: ""
          }, {
            default: vue.withCtx(() => [
              vue.createElementVNode(
                "view",
                { class: "" },
                vue.toDisplayString($setup.form.auditName),
                1
                /* TEXT */
              )
            ]),
            _: 1
            /* STABLE */
          })
        ]),
        _: 1
        /* STABLE */
      }, 8, ["model", "rules"]),
      vue.createElementVNode("view", { class: "mt-[60px] w-full" }, [
        vue.createVNode(_component_up_button, {
          type: "primary",
          text: "提交",
          shape: "square",
          onClick: $setup.onSubmit
        })
      ])
    ]);
  }
  const PagesUserTraceApply = /* @__PURE__ */ _export_sfc(_sfc_main$9, [["render", _sfc_render$8], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/user/trace/apply.vue"]]);
  const _sfc_main$8 = {
    __name: "index",
    setup(__props, { expose: __expose }) {
      __expose();
      const state = vue.reactive({
        list: [],
        pageNum: 1,
        nickName: "",
        loadStatus: "loadmore"
      });
      const toDetail = (id) => {
        uni.navigateTo({
          url: "/pages/user/case/detail?id=" + id
        });
      };
      const getList = async () => {
        state.loadStatus = "loading";
        const {
          retCode,
          result
        } = await uni.Request.listExceptionPage({
          pageSize: "6",
          nickName: state.nickName,
          pageNumber: state.pageNum
        });
        if (retCode == "000") {
          state.loadStatus = "loadmore";
          if (result && result.records.length) {
            state.list.push(...result.records);
          } else {
            state.loadStatus = "nomore";
          }
          formatAppLog("log", "at pages/admin/exceptionReport/index.vue:75", state.list);
        }
      };
      const onSearch = () => {
        state.list = [];
        state.pageNum = 1;
        getList();
      };
      const scrolltolower = () => {
        if (state.loadStatus !== "loadmore")
          return;
        state.pageNum += 1;
        getList();
      };
      onLoad(() => {
        getList();
      });
      const __returned__ = { state, toDetail, getList, onSearch, scrolltolower, ref: vue.ref, reactive: vue.reactive, get onLoad() {
        return onLoad;
      }, get Empty() {
        return Empty;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$7(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_search = resolveEasycom(vue.resolveDynamicComponent("up-search"), __easycom_0$2);
    const _component_up_loadmore = resolveEasycom(vue.resolveDynamicComponent("up-loadmore"), __easycom_1$4);
    return vue.openBlock(), vue.createElementBlock("view", { class: "" }, [
      vue.createVNode(_component_up_search, {
        placeholder: "取保候审人姓名",
        modelValue: $setup.state.nickName,
        "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.state.nickName = $event),
        showAction: false,
        class: "pt-[10px] px-[10px]",
        onSearch: $setup.onSearch
      }, null, 8, ["modelValue"]),
      $setup.state.list.length ? (vue.openBlock(), vue.createElementBlock(
        "scroll-view",
        {
          key: 0,
          class: "h-[90vh]",
          "scroll-y": "",
          onScrolltolower: $setup.scrolltolower
        },
        [
          (vue.openBlock(true), vue.createElementBlock(
            vue.Fragment,
            null,
            vue.renderList($setup.state.list, (item) => {
              return vue.openBlock(), vue.createElementBlock("view", { class: "relative text-[#666] bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px] flex flex-col justify-center" }, [
                vue.createElementVNode("view", { class: "flex items-center" }, [
                  vue.createElementVNode("image", {
                    src: _imports_0,
                    mode: "",
                    class: "w-[50px] h-[50px] rounded-[4px] mr-[10px]"
                  }),
                  vue.createElementVNode("view", { class: "" }, [
                    vue.createElementVNode("view", null, [
                      vue.createElementVNode(
                        "text",
                        { class: "font-bold text-[16px] text-[#333]" },
                        vue.toDisplayString(item.nickName),
                        1
                        /* TEXT */
                      )
                    ]),
                    vue.createElementVNode(
                      "view",
                      { class: "my-[10px]" },
                      " (" + vue.toDisplayString(item.accusationTypeStr) + ") ",
                      1
                      /* TEXT */
                    )
                  ])
                ]),
                (vue.openBlock(true), vue.createElementBlock(
                  vue.Fragment,
                  null,
                  vue.renderList(item.scoreRecordList, (subItem) => {
                    return vue.openBlock(), vue.createElementBlock("view", {
                      class: "bg-[#fff5f4] text-[#f00] flex justify-between px-[10px] py-[6px] my-[5px] rounded-[4px]",
                      key: subItem
                    }, [
                      vue.createElementVNode(
                        "view",
                        { class: "" },
                        vue.toDisplayString(subItem.exceptionNum) + "次 ",
                        1
                        /* TEXT */
                      ),
                      vue.createElementVNode(
                        "view",
                        { class: "" },
                        vue.toDisplayString(subItem.behavior),
                        1
                        /* TEXT */
                      ),
                      vue.createElementVNode(
                        "view",
                        { class: "" },
                        vue.toDisplayString(subItem.totalScore) + "分 ",
                        1
                        /* TEXT */
                      )
                    ]);
                  }),
                  128
                  /* KEYED_FRAGMENT */
                ))
              ]);
            }),
            256
            /* UNKEYED_FRAGMENT */
          )),
          vue.createVNode(_component_up_loadmore, {
            status: $setup.state.loadStatus
          }, null, 8, ["status"])
        ],
        32
        /* NEED_HYDRATION */
      )) : (vue.openBlock(), vue.createBlock($setup["Empty"], {
        key: 1,
        text: "暂无异常报告"
      }))
    ]);
  }
  const PagesAdminExceptionReportIndex = /* @__PURE__ */ _export_sfc(_sfc_main$8, [["render", _sfc_render$7], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/admin/exceptionReport/index.vue"]]);
  const _sfc_main$7 = {
    __name: "index",
    setup(__props, { expose: __expose }) {
      __expose();
      const keyword = vue.ref("");
      const list = vue.ref([
        {
          name: "张伟",
          time: "2024/11/22 11:11:11",
          duration: "7",
          address: "厦门检察院",
          type: "0"
        },
        {
          name: "张伟",
          time: "2024/11/22 11:11:11",
          duration: "7",
          address: "厦门检察院",
          type: "2"
        },
        {
          name: "张伟",
          time: "2024/11/22 11:11:11",
          duration: "7",
          address: "厦门检察院",
          type: "2"
        },
        {
          name: "张伟",
          time: "2024/11/22 11:11:11",
          duration: "7",
          address: "厦门检察院",
          type: "2"
        }
      ]);
      const toMap = () => {
        uni.navigateTo({
          url: "/pages/map/index"
        });
      };
      const __returned__ = { keyword, list, toMap, ref: vue.ref, get Empty() {
        return Empty;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$6(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_search = resolveEasycom(vue.resolveDynamicComponent("up-search"), __easycom_0$2);
    return vue.openBlock(), vue.createElementBlock("view", { class: "" }, [
      vue.createVNode(_component_up_search, {
        placeholder: "取保候审人姓名",
        modelValue: $setup.keyword,
        "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.keyword = $event),
        showAction: false,
        class: "pt-[10px] px-[10px]"
      }, null, 8, ["modelValue"]),
      vue.createCommentVNode("v-if", true),
      (vue.openBlock(true), vue.createElementBlock(
        vue.Fragment,
        null,
        vue.renderList($setup.list, (item) => {
          return vue.openBlock(), vue.createElementBlock("view", {
            class: "relative text-[#666] bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px] flex",
            key: item,
            onClick: ($event) => $setup.toMap(item)
          }, [
            vue.createElementVNode("view", { class: "mr-[12px] relative w-[120px]" }, [
              (vue.openBlock(true), vue.createElementBlock(
                vue.Fragment,
                null,
                vue.renderList($setup.list, (item2, index2) => {
                  return vue.openBlock(), vue.createElementBlock(
                    "image",
                    {
                      src: _imports_0,
                      mode: "",
                      class: "w-[50px] h-[50px] rounded-[25px] absolute",
                      style: vue.normalizeStyle({ left: `${index2 * 16}px` })
                    },
                    null,
                    4
                    /* STYLE */
                  );
                }),
                256
                /* UNKEYED_FRAGMENT */
              ))
            ]),
            vue.createElementVNode("view", { class: "flex-1" }, [
              vue.createElementVNode("view", null, [
                vue.createElementVNode(
                  "text",
                  { class: "font-bold text-[18px] text-[#333]" },
                  vue.toDisplayString(item.name),
                  1
                  /* TEXT */
                )
              ]),
              vue.createElementVNode(
                "view",
                { class: "my-[10px]" },
                vue.toDisplayString(item.time),
                1
                /* TEXT */
              ),
              vue.createElementVNode(
                "view",
                { class: "my-[5px]" },
                " 地点：" + vue.toDisplayString(item.address),
                1
                /* TEXT */
              ),
              vue.createElementVNode(
                "view",
                { class: "my-[5px]" },
                " 时间：" + vue.toDisplayString(item.time),
                1
                /* TEXT */
              ),
              vue.createElementVNode("view", { class: "my-[5px]" }, " 时长：" + vue.toDisplayString("1小时0分50秒"))
            ])
          ], 8, ["onClick"]);
        }),
        128
        /* KEYED_FRAGMENT */
      ))
    ]);
  }
  const PagesAdminTouchWarnIndex = /* @__PURE__ */ _export_sfc(_sfc_main$7, [["render", _sfc_render$6], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/admin/touchWarn/index.vue"]]);
  const _sfc_main$6 = {
    __name: "index",
    setup(__props, { expose: __expose }) {
      __expose();
      const userStore = useUserStore();
      const state = vue.reactive({
        appealName: "",
        list: [],
        pageNum: 1,
        loadStatus: "loadmore",
        appealTypeObj: {
          0: "App异常申诉",
          1: "进入禁止区域申诉"
        },
        colorObj: {
          "0": "#ffaa00",
          "1": "#0055ff",
          "2": "#f00"
        },
        bgcolorObj: {
          "0": "rgb(254,238,177)",
          "1": "rgb(217,234,250)",
          "2": "rgb(247,163,163)"
        },
        statusObj: {
          "0": "待处理",
          "1": "已同意",
          "2": "已拒绝"
        }
      });
      const toDetail = (id) => {
        uni.navigateTo({
          url: "/pages/admin/appeal/detail?id=" + id
        });
      };
      const getList = async () => {
        state.loadStatus = "loading";
        const {
          retCode,
          result
        } = await uni.Request.appealRecordListPage({
          pageSize: "6",
          appealName: state.appealName,
          pageNumber: state.pageNum
        });
        if (retCode == "000") {
          formatAppLog("log", "at pages/admin/appeal/index.vue:82", 11, result);
          state.loadStatus = "loadmore";
          if (result && result.records.length) {
            state.list.push(...result.records);
          } else {
            state.loadStatus = "nomore";
          }
          formatAppLog("log", "at pages/admin/appeal/index.vue:89", state.list);
        }
      };
      const scrolltolower = () => {
        if (state.loadStatus !== "loadmore")
          return;
        state.pageNum += 1;
        getList();
      };
      const onSearch = () => {
        state.list = [];
        state.pageNum = 1;
        getList();
      };
      onShow(() => {
        onSearch();
        if (userStore.userInfo.type == "5")
          uni.setNavigationBarTitle({
            title: "申诉记录"
          });
      });
      const __returned__ = { userStore, state, toDetail, getList, scrolltolower, onSearch, reactive: vue.reactive, ref: vue.ref, get useUserStore() {
        return useUserStore;
      }, get onShow() {
        return onShow;
      }, get Empty() {
        return Empty;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$5(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_search = resolveEasycom(vue.resolveDynamicComponent("up-search"), __easycom_0$2);
    const _component_up_loadmore = resolveEasycom(vue.resolveDynamicComponent("up-loadmore"), __easycom_1$4);
    return vue.openBlock(), vue.createElementBlock("view", { class: "" }, [
      $setup.userStore.userInfo.type == "3" ? (vue.openBlock(), vue.createBlock(_component_up_search, {
        key: 0,
        placeholder: "取保候审人姓名",
        modelValue: $setup.state.appealName,
        "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.state.appealName = $event),
        showAction: false,
        class: "pt-[10px] px-[10px]",
        onSearch: $setup.onSearch
      }, null, 8, ["modelValue"])) : vue.createCommentVNode("v-if", true),
      vue.createCommentVNode("v-if", true),
      $setup.state.list.length ? (vue.openBlock(), vue.createElementBlock(
        "scroll-view",
        {
          key: 2,
          class: "h-[90vh]",
          "scroll-y": "",
          onScrolltolower: $setup.scrolltolower
        },
        [
          (vue.openBlock(true), vue.createElementBlock(
            vue.Fragment,
            null,
            vue.renderList($setup.state.list, (item) => {
              return vue.openBlock(), vue.createElementBlock("view", {
                class: "relative text-[#666] bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px]",
                key: item,
                onClick: ($event) => $setup.toDetail(item.appealRecordId)
              }, [
                vue.createElementVNode(
                  "view",
                  {
                    class: "absolute right-0 top-0 px-[10px] py-[4px] rounded-[4px]",
                    style: vue.normalizeStyle({ color: $setup.state.colorObj[item.auditStatus], background: $setup.state.bgcolorObj[item.auditStatus] })
                  },
                  vue.toDisplayString($setup.state.statusObj[item.auditStatus]),
                  5
                  /* TEXT, STYLE */
                ),
                vue.createElementVNode(
                  "view",
                  { class: "font-bold text-[18px] text-[#333]" },
                  vue.toDisplayString(item.appealName + "提交的" + $setup.state.appealTypeObj[item.appealType]),
                  1
                  /* TEXT */
                ),
                vue.createElementVNode("view", { class: "my-[16px] text-[14px]" }, [
                  vue.createCommentVNode(" item.appealTime+ "),
                  vue.createTextVNode(
                    " " + vue.toDisplayString(item.appealEvent),
                    1
                    /* TEXT */
                  )
                ])
              ], 8, ["onClick"]);
            }),
            128
            /* KEYED_FRAGMENT */
          )),
          vue.createVNode(_component_up_loadmore, {
            status: $setup.state.loadStatus
          }, null, 8, ["status"])
        ],
        32
        /* NEED_HYDRATION */
      )) : (vue.openBlock(), vue.createBlock($setup["Empty"], {
        key: 3,
        text: "暂无申诉记录"
      }))
    ]);
  }
  const PagesAdminAppealIndex = /* @__PURE__ */ _export_sfc(_sfc_main$6, [["render", _sfc_render$5], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/admin/appeal/index.vue"]]);
  const _sfc_main$5 = {
    __name: "detail",
    setup(__props, { expose: __expose }) {
      __expose();
      const userStore = useUserStore();
      const detailInfo = vue.ref({});
      const state = vue.reactive({
        appealRecordId: "",
        auditOpinion: "",
        exceptionTypeObj: {
          "0": "定位异常"
        },
        statusImgObj: {
          0: "../../../static/image/pending.png",
          1: "../../../static/image/agreed.png",
          2: "../../../static/image/refused.png"
        }
      });
      const onSubmit = async (auditResult) => {
        const {
          retCode,
          retMessage
        } = await uni.Request.handleAppealRecord({
          appealRecordId: state.appealRecordId,
          auditOpinion: state.auditOpinion,
          auditResult
        });
        if (retCode == "000") {
          uni.showToast({
            icon: "none",
            title: retMessage
          });
          uni.navigateBack();
        }
      };
      onLoad(async (e) => {
        state.appealRecordId = e.id;
        ({
          "3": uni.Request.appealRecordDetail,
          "5": uni.Request.getSignAppealInfo
        });
        const {
          retCode,
          result
        } = await uni.Request.appealRecordDetail({
          appealRecordId: e.id
          // signAppealId: e.id
        });
        if (retCode == "000")
          detailInfo.value = result;
      });
      const __returned__ = { userStore, detailInfo, state, onSubmit, get Description() {
        return Description;
      }, reactive: vue.reactive, ref: vue.ref, get onLoad() {
        return onLoad;
      }, get useUserStore() {
        return useUserStore;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$4(_ctx, _cache, $props, $setup, $data, $options) {
    var _a;
    const _component_u_icon = resolveEasycom(vue.resolveDynamicComponent("u-icon"), __easycom_1$b);
    const _component_up_upload = resolveEasycom(vue.resolveDynamicComponent("up-upload"), __easycom_1$2);
    const _component_up_textarea = resolveEasycom(vue.resolveDynamicComponent("up-textarea"), __easycom_2);
    const _component_up_button = resolveEasycom(vue.resolveDynamicComponent("up-button"), __easycom_5$1);
    return vue.openBlock(), vue.createElementBlock("view", { class: "p-[16px] bg-white relative" }, [
      vue.createVNode(_component_u_icon, {
        name: $setup.state.statusImgObj[$setup.detailInfo.auditStatus || $setup.detailInfo.appealStatus],
        class: "absolute right-[20px] top-[20px]",
        size: "60"
      }, null, 8, ["name"]),
      vue.createVNode($setup["Description"], {
        label: "申诉人",
        value: $setup.detailInfo.appealName || $setup.detailInfo.nickName
      }, null, 8, ["value"]),
      $setup.userStore.userInfo.type == "5" ? (vue.openBlock(), vue.createBlock($setup["Description"], {
        key: 0,
        label: "签到时间",
        value: $setup.detailInfo.signTime
      }, null, 8, ["value"])) : vue.createCommentVNode("v-if", true),
      $setup.userStore.userInfo.type == "3" ? (vue.openBlock(), vue.createBlock($setup["Description"], {
        key: 1,
        label: "提交时间",
        value: $setup.detailInfo.appealTime
      }, null, 8, ["value"])) : vue.createCommentVNode("v-if", true),
      $setup.userStore.userInfo.type == "3" ? (vue.openBlock(), vue.createBlock($setup["Description"], {
        key: 2,
        label: "申诉事件",
        value: $setup.detailInfo.appealEvent
      }, null, 8, ["value"])) : vue.createCommentVNode("v-if", true),
      $setup.userStore.userInfo.type == "5" ? (vue.openBlock(), vue.createBlock($setup["Description"], {
        key: 3,
        label: "异常类型",
        value: $setup.state.exceptionTypeObj[$setup.detailInfo.exceptionType]
      }, null, 8, ["value"])) : vue.createCommentVNode("v-if", true),
      vue.createVNode($setup["Description"], {
        label: "申诉原因",
        value: $setup.detailInfo.appealReason
      }, null, 8, ["value"]),
      ((_a = $setup.detailInfo.fileList) == null ? void 0 : _a.length) ? (vue.openBlock(), vue.createBlock(_component_up_upload, {
        key: 4,
        fileList: $setup.detailInfo.fileList,
        name: "1",
        deletable: false,
        maxCount: 3
      }, {
        default: vue.withCtx(() => [
          vue.createElementVNode("view", { class: "" })
        ]),
        _: 1
        /* STABLE */
      }, 8, ["fileList"])) : vue.createCommentVNode("v-if", true),
      vue.createVNode($setup["Description"], {
        label: "审批人",
        value: ($setup.detailInfo.auditName || $setup.detailInfo.approvalName) + ($setup.detailInfo.job ? " (检察官)" : " (民警)")
      }, null, 8, ["value"]),
      [1, 2].includes($setup.detailInfo.auditStatus) || [1, 2].includes($setup.detailInfo.appealStatus) ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 5 },
        [
          vue.createVNode($setup["Description"], {
            label: "审批时间",
            value: $setup.detailInfo.auditTime || $setup.detailInfo.approvalTime
          }, null, 8, ["value"]),
          $setup.userStore.userInfo.type == "3" ? (vue.openBlock(), vue.createBlock($setup["Description"], {
            key: 0,
            label: "审批结果",
            value: $setup.detailInfo.auditResult == "1" ? "通过" : "拒绝"
          }, null, 8, ["value"])) : vue.createCommentVNode("v-if", true),
          $setup.userStore.userInfo.type == "5" ? (vue.openBlock(), vue.createBlock($setup["Description"], {
            key: 1,
            label: "审批结果",
            value: $setup.detailInfo.appealStatus == "1" ? "通过" : "拒绝"
          }, null, 8, ["value"])) : vue.createCommentVNode("v-if", true),
          vue.createVNode($setup["Description"], {
            label: "审批意见",
            value: $setup.detailInfo.auditOpinion || $setup.detailInfo.approvalOpinion
          }, null, 8, ["value"])
        ],
        64
        /* STABLE_FRAGMENT */
      )) : vue.createCommentVNode("v-if", true),
      $setup.detailInfo.auditStatus == "0" && $setup.userStore.userInfo.type == "5" ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 6 },
        [
          vue.createVNode($setup["Description"], {
            label: "审批意见",
            bold: ""
          }, {
            value: vue.withCtx(() => [
              vue.createElementVNode("view", { class: "font-normal" }, [
                vue.createVNode(_component_up_textarea, {
                  modelValue: $setup.state.auditOpinion,
                  "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.state.auditOpinion = $event),
                  placeholder: "请输入审批意见",
                  count: "",
                  maxlength: "200"
                }, null, 8, ["modelValue"])
              ])
            ]),
            _: 1
            /* STABLE */
          }),
          vue.createElementVNode("view", { class: "flex justify-between mt-[40px] gap-10" }, [
            vue.createVNode(_component_up_button, {
              text: "拒绝",
              shape: "circle",
              onClick: _cache[1] || (_cache[1] = ($event) => $setup.onSubmit(2))
            }),
            vue.createVNode(_component_up_button, {
              type: "primary",
              text: "同意",
              shape: "circle",
              onClick: _cache[2] || (_cache[2] = ($event) => $setup.onSubmit(1))
            })
          ])
        ],
        64
        /* STABLE_FRAGMENT */
      )) : vue.createCommentVNode("v-if", true)
    ]);
  }
  const PagesAdminAppealDetail = /* @__PURE__ */ _export_sfc(_sfc_main$5, [["render", _sfc_render$4], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/admin/appeal/detail.vue"]]);
  const _sfc_main$4 = {
    __name: "index",
    setup(__props, { expose: __expose }) {
      __expose();
      const state = vue.reactive({
        title: "",
        list: [],
        pageNum: 1,
        loadStatus: "loadmore",
        colorObj: {
          "0": "#0055ff",
          "1": "#f00"
        },
        bgcolorObj: {
          "0": "rgb(217,234,250)",
          "1": "rgb(247,163,163)"
        },
        statusObj: {
          "0": "进行中",
          "1": "已结束"
        }
      });
      const toDetail = (id) => {
        uni.navigateTo({
          url: "/pages/user/activity/detail?id=" + id
        });
      };
      const toPublish = () => {
        uni.navigateTo({
          url: "/pages/admin/publish/publish"
        });
      };
      const getList = async () => {
        state.loadStatus = "loading";
        const {
          retCode,
          result
        } = await uni.Request.chargeTaskListPage({
          pageSize: "6",
          title: state.title,
          pageNumber: state.pageNum
        });
        if (retCode == "000") {
          formatAppLog("log", "at pages/admin/publish/index.vue:92", 11, result);
          state.loadStatus = "loadmore";
          if (result && result.records.length) {
            state.list.push(...result.records);
          } else {
            state.loadStatus = "nomore";
          }
          formatAppLog("log", "at pages/admin/publish/index.vue:99", state.list);
        }
      };
      const scrolltolower = () => {
        if (state.loadStatus !== "loadmore")
          return;
        state.pageNum += 1;
        getList();
      };
      const onSearch = () => {
        state.list = [];
        state.pageNum = 1;
        getList();
      };
      onShow(() => {
        onSearch();
      });
      const __returned__ = { state, toDetail, toPublish, getList, scrolltolower, onSearch, reactive: vue.reactive, ref: vue.ref, get onShow() {
        return onShow;
      }, get Empty() {
        return Empty;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$3(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_search = resolveEasycom(vue.resolveDynamicComponent("up-search"), __easycom_0$2);
    const _component_up_loadmore = resolveEasycom(vue.resolveDynamicComponent("up-loadmore"), __easycom_1$4);
    const _component_up_button = resolveEasycom(vue.resolveDynamicComponent("up-button"), __easycom_5$1);
    return vue.openBlock(), vue.createElementBlock("view", { class: "flex flex-col" }, [
      vue.createVNode(_component_up_search, {
        placeholder: "请输入关键词",
        modelValue: $setup.state.title,
        "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.state.title = $event),
        showAction: false,
        class: "pt-[16px] px-[16px]",
        onSearch: $setup.onSearch
      }, null, 8, ["modelValue"]),
      vue.createElementVNode("view", { class: "pb-[50px]" }, [
        $setup.state.list.length ? (vue.openBlock(), vue.createElementBlock(
          "scroll-view",
          {
            key: 0,
            class: "h-[90vh]",
            "scroll-y": "",
            onScrolltolower: $setup.scrolltolower
          },
          [
            (vue.openBlock(true), vue.createElementBlock(
              vue.Fragment,
              null,
              vue.renderList($setup.state.list, (item) => {
                return vue.openBlock(), vue.createElementBlock("view", {
                  class: "relative flex-1 text-[#666] bg-white rounded-[6px] border border-[#ccc] border-solid m-[16px] p-[16px]",
                  key: item,
                  onClick: ($event) => $setup.toDetail(item.taskId)
                }, [
                  vue.createElementVNode(
                    "view",
                    {
                      class: "absolute right-0 top-0 px-[10px] py-[4px] rounded-[4px]",
                      style: vue.normalizeStyle({ color: $setup.state.colorObj[item.type], background: $setup.state.bgcolorObj[item.type] })
                    },
                    vue.toDisplayString($setup.state.statusObj[item.type]),
                    5
                    /* TEXT, STYLE */
                  ),
                  vue.createElementVNode(
                    "view",
                    { class: "font-bold text-[18px] text-[#333]" },
                    vue.toDisplayString(item.title),
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode(
                    "view",
                    { class: "my-[10px]" },
                    vue.toDisplayString(item.publishTime),
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode(
                    "view",
                    { class: "my-[5px]" },
                    " 发布人：" + vue.toDisplayString(item.publishName) + " (" + vue.toDisplayString(item.job ? "检察官" : "民警") + ") ",
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode(
                    "view",
                    { class: "my-[5px]" },
                    " 接收人：" + vue.toDisplayString(item.receiveName),
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode(
                    "view",
                    { class: "my-[5px]" },
                    " 截止时间：" + vue.toDisplayString(item.deadline),
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode("view", { class: "" }, [
                    vue.createTextVNode(" 激励分额："),
                    vue.createElementVNode(
                      "text",
                      { class: "bg-blue-600 text-white rounded-[4px] py-[2px] px-[4px]" },
                      vue.toDisplayString(item.score) + "分",
                      1
                      /* TEXT */
                    )
                  ])
                ], 8, ["onClick"]);
              }),
              128
              /* KEYED_FRAGMENT */
            )),
            vue.createVNode(_component_up_loadmore, {
              status: $setup.state.loadStatus
            }, null, 8, ["status"])
          ],
          32
          /* NEED_HYDRATION */
        )) : (vue.openBlock(), vue.createBlock($setup["Empty"], {
          key: 1,
          text: "暂无活动任务"
        }))
      ]),
      vue.createElementVNode("view", { class: "fixed bottom-0 w-full" }, [
        vue.createElementVNode("view", { class: "px-[20px]" }, [
          vue.createVNode(_component_up_button, {
            type: "primary",
            text: "新建任务",
            shape: "square",
            onClick: $setup.toPublish
          })
        ])
      ])
    ]);
  }
  const PagesAdminPublishIndex = /* @__PURE__ */ _export_sfc(_sfc_main$4, [["render", _sfc_render$3], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/admin/publish/index.vue"]]);
  const _sfc_main$3 = {
    // model: {
    // 	prop: 'value',
    // 	event: 'change'
    // },
    props: {
      // picker组件绑定值，默认 name 用，拼接
      value: {
        type: String,
        default: ""
      },
      // 数据源
      columns: {
        type: Array,
        default: () => {
          return [];
        }
      },
      // 数据显示格式化
      filter: {
        type: Object,
        default: () => {
          return {
            label: "label",
            value: "value"
          };
        }
      },
      // 是否禁用
      disabled: {
        type: Boolean,
        default: false
      },
      // 选中后颜色
      activedColor: {
        type: String,
        default: "#F58621"
      },
      // 文本对齐方式
      inputAlign: {
        type: String,
        default: "left"
      },
      // 默认提示
      placeholder: {
        type: String,
        default: "请选择"
      }
    },
    data() {
      return {
        show: false,
        val: "",
        columnsList: [],
        value_chx: []
      };
    },
    watch: {
      value: {
        handler(n) {
          if (n)
            this.reShow();
        },
        immediate: true
      },
      columns: {
        handler(n) {
          if (n.length) {
            this.columnsList = n;
            for (let val of this.columnsList) {
              this.$set(val, "_check", false);
            }
          }
        },
        immediate: true
      }
    },
    methods: {
      showPicker() {
        if (this.disabled)
          return;
        this.show = true;
      },
      reShow() {
        let data = this.value.split(",");
        setTimeout(() => {
          let ary = [];
          for (let val of this.columnsList) {
            if (data.includes(val[this.filter.value])) {
              val._check = true;
              ary.push(val[this.filter.label]);
            }
          }
          this.val = ary.join(",");
        }, 100);
      },
      checkItem(col, inx) {
        col._check = !col._check;
      },
      confirm() {
        let value2 = [], label = [];
        this.value_chx = this.columns.filter((v) => v._check);
        for (let val of this.value_chx) {
          value2.push(val[this.filter.value]);
          label.push(val[this.filter.label]);
        }
        this.show = false;
        this.val = label.join(",");
        this.$emit("update:value", value2);
        this.$emit("input", value2.join(","));
        this.$emit("confirm", this.value_chx, value2, label);
      }
    }
  };
  function _sfc_render$2(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_input = resolveEasycom(vue.resolveDynamicComponent("up-input"), __easycom_0$4);
    const _component_up_icon = resolveEasycom(vue.resolveDynamicComponent("up-icon"), __easycom_1$b);
    const _component_up_popup = resolveEasycom(vue.resolveDynamicComponent("up-popup"), __easycom_2$2);
    return vue.openBlock(), vue.createElementBlock("view", { class: "g-picker" }, [
      vue.createElementVNode("view", {
        class: "g-picker-value",
        onClick: _cache[1] || (_cache[1] = (...args) => $options.showPicker && $options.showPicker(...args))
      }, [
        vue.createVNode(_component_up_input, {
          modelValue: $data.val,
          "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $data.val = $event),
          disabled: "",
          disabledColor: "#fff",
          inputAlign: $props.inputAlign,
          border: "bottom",
          placeholder: $props.placeholder,
          style: { "pointer-events": "none" }
        }, null, 8, ["modelValue", "inputAlign", "placeholder"]),
        !$props.disabled ? (vue.openBlock(), vue.createBlock(_component_up_icon, {
          key: 0,
          name: "arrow-right",
          color: "#c0c4cc"
        })) : vue.createCommentVNode("v-if", true)
      ]),
      vue.createVNode(_component_up_popup, {
        show: $data.show,
        round: 6,
        mode: "bottom"
      }, {
        default: vue.withCtx(() => [
          vue.createElementVNode("view", { class: "g-picker-con" }, [
            vue.createElementVNode("view", { class: "g-picker-operate" }, [
              vue.createElementVNode("text", {
                onClick: _cache[2] || (_cache[2] = ($event) => $data.show = false)
              }, "取消"),
              vue.createElementVNode("text", {
                onClick: _cache[3] || (_cache[3] = (...args) => $options.confirm && $options.confirm(...args))
              }, "确认")
            ]),
            vue.createElementVNode("view", { class: "g-picker-list" }, [
              (vue.openBlock(true), vue.createElementBlock(
                vue.Fragment,
                null,
                vue.renderList($data.columnsList, (col, inx) => {
                  return vue.openBlock(), vue.createElementBlock("view", {
                    class: "g-picker-item",
                    key: inx,
                    onClick: ($event) => $options.checkItem(col, inx)
                  }, [
                    vue.createElementVNode(
                      "view",
                      {
                        class: vue.normalizeClass(["g-picker-item_label", col._check ? "g-picker-item--actived" : ""]),
                        style: vue.normalizeStyle({ color: col._check ? $props.activedColor : "#333" })
                      },
                      vue.toDisplayString(col[$props.filter.label]),
                      7
                      /* TEXT, CLASS, STYLE */
                    ),
                    vue.withDirectives(vue.createVNode(_component_up_icon, {
                      class: "g-picker-item_icon",
                      name: "checkbox-mark",
                      color: $props.activedColor
                    }, null, 8, ["color"]), [
                      [vue.vShow, col._check]
                    ])
                  ], 8, ["onClick"]);
                }),
                128
                /* KEYED_FRAGMENT */
              ))
            ])
          ])
        ]),
        _: 1
        /* STABLE */
      }, 8, ["show"])
    ]);
  }
  const GPicker = /* @__PURE__ */ _export_sfc(_sfc_main$3, [["render", _sfc_render$2], ["__scopeId", "data-v-87bc5677"], ["__file", "C:/Users/25576/Desktop/code/ds-move/components/GPicker.vue"]]);
  const _sfc_main$2 = {
    __name: "publish",
    setup(__props, { expose: __expose }) {
      __expose();
      const formRef = vue.ref("");
      const dateRef = vue.ref("");
      const form = vue.reactive({
        title: "",
        taskDetail: null,
        deadline1: null,
        score: void 0,
        receiveIds: []
      });
      const state = vue.reactive({
        userList: [],
        setDefault(value2) {
          if (value2)
            return;
          dateRef.value.updateColumnValue(moment(void 0, 2));
          dateRef.value.innerValue = getTimestamp();
        },
        vaildItem(name) {
          formRef.value.validateField(name);
        },
        selectDate() {
          state.vaildItem("deadline1");
          if (form.deadline1 < (/* @__PURE__ */ new Date()).getTime()) {
            setTimeout(() => {
              form.deadline1 = null;
            }, 100);
            uni.showToast({
              icon: "none",
              title: "截止时间不能早于当前时间"
            });
          }
        }
      });
      const rules2 = vue.ref({
        title: [{
          type: "string",
          required: true,
          message: "请输入标题",
          trigger: ["blur", "change"]
        }],
        taskDetail: [{
          type: "string",
          required: true,
          message: "请输入任务详情",
          trigger: ["blur", "change"]
        }],
        score: [{
          type: "number",
          required: true,
          message: "请输入激励分值",
          trigger: ["blur", "change"]
        }],
        receiveIds: [{
          type: "array",
          required: true,
          message: "请选择接收人",
          trigger: ["blur", "change"]
        }],
        deadline1: [{
          type: "date",
          required: true,
          message: "请选择截止时间",
          trigger: ["blur", "change"]
        }]
      });
      const checkValue = (value2) => {
        if (value2 < 1) {
          form.score = 1;
          return;
        }
        form.score = Math.round(value2.replace(/^0+/, ""));
      };
      const onSubmit = async () => {
        formatAppLog("log", "at pages/admin/publish/publish.vue:116", form);
        const valid = await formRef.value.validate();
        if (valid) {
          form.deadline = moment(form.deadline1, 2);
          const {
            retCode,
            retMessage
          } = await uni.Request.insertTask(form);
          if (retCode === "000") {
            uni.showToast({
              icon: "none",
              title: retMessage
            });
            uni.navigateBack();
          }
        }
      };
      onLoad(async () => {
        const {
          retCode,
          result
        } = await uni.Request.listByChargeUserId();
        if (retCode == "000") {
          let userList = result.map((item) => {
            return {
              id: item.userId,
              nickName: item.nickName
            };
          });
          state.userList = userList;
        }
      });
      const __returned__ = { formRef, dateRef, form, state, rules: rules2, checkValue, onSubmit, reactive: vue.reactive, ref: vue.ref, get onLoad() {
        return onLoad;
      }, get moment() {
        return moment;
      }, get getTimestamp() {
        return getTimestamp;
      }, get GPicker() {
        return GPicker;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$1(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_up_input = resolveEasycom(vue.resolveDynamicComponent("up-input"), __easycom_0$4);
    const _component_up_form_item = resolveEasycom(vue.resolveDynamicComponent("up-form-item"), __easycom_1$5);
    const _component_up_textarea = resolveEasycom(vue.resolveDynamicComponent("up-textarea"), __easycom_2);
    const _component_up_datetime_picker = resolveEasycom(vue.resolveDynamicComponent("up-datetime-picker"), __easycom_3$1);
    const _component_up_form = resolveEasycom(vue.resolveDynamicComponent("up-form"), __easycom_4$2);
    const _component_up_button = resolveEasycom(vue.resolveDynamicComponent("up-button"), __easycom_5$1);
    return vue.openBlock(), vue.createElementBlock("view", { class: "p-[16px] bg-white" }, [
      vue.createVNode(_component_up_form, {
        model: $setup.form,
        rules: $setup.rules,
        ref: "formRef",
        labelPosition: "top",
        labelWidth: "200"
      }, {
        default: vue.withCtx(() => [
          vue.createVNode(_component_up_form_item, {
            label: "标题",
            prop: "title",
            borderBottom: "",
            required: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode(_component_up_input, {
                modelValue: $setup.form.title,
                "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.form.title = $event),
                maxlength: "50",
                border: "bottom",
                placeholder: "请输入任务标题"
              }, null, 8, ["modelValue"])
            ]),
            _: 1
            /* STABLE */
          }),
          vue.createVNode(_component_up_form_item, {
            label: "任务详情",
            prop: "taskDetail",
            borderBottom: "",
            required: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode(_component_up_textarea, {
                modelValue: $setup.form.taskDetail,
                "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => $setup.form.taskDetail = $event),
                placeholder: "请输入任务详情",
                count: "",
                maxlength: "200"
              }, null, 8, ["modelValue"])
            ]),
            _: 1
            /* STABLE */
          }),
          vue.createVNode(_component_up_form_item, {
            label: "接收人",
            prop: "receiveIds",
            borderBottom: "",
            required: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode($setup["GPicker"], {
                value: $setup.form.receiveIds,
                "onUpdate:value": _cache[2] || (_cache[2] = ($event) => $setup.form.receiveIds = $event),
                filter: { label: "nickName", value: "id" },
                columns: $setup.state.userList,
                onConfirm: _cache[3] || (_cache[3] = ($event) => $setup.state.vaildItem("receiveIds"))
              }, null, 8, ["value", "columns"])
            ]),
            _: 1
            /* STABLE */
          }),
          vue.createVNode(_component_up_form_item, {
            label: "截止时间",
            prop: "deadline1",
            borderBottom: "",
            required: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode(_component_up_datetime_picker, {
                hasInput: "",
                modelValue: $setup.form.deadline1,
                "onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => $setup.form.deadline1 = $event),
                title: "截止时间",
                ref: "dateRef",
                mode: "date",
                onClick: _cache[5] || (_cache[5] = ($event) => $setup.state.setDefault($setup.form.deadline1)),
                placeholder: "请选择截止时间",
                onConfirm: $setup.state.selectDate
              }, null, 8, ["modelValue", "onConfirm"])
            ]),
            _: 1
            /* STABLE */
          }),
          vue.createVNode(_component_up_form_item, {
            label: "激励分值",
            prop: "score",
            borderBottom: "",
            required: ""
          }, {
            default: vue.withCtx(() => [
              vue.createVNode(_component_up_input, {
                modelValue: $setup.form.score,
                "onUpdate:modelValue": _cache[6] || (_cache[6] = ($event) => $setup.form.score = $event),
                onBlur: $setup.checkValue,
                type: "digit",
                border: "bottom",
                placeholder: "请输入激励分值"
              }, null, 8, ["modelValue"])
            ]),
            _: 1
            /* STABLE */
          })
        ]),
        _: 1
        /* STABLE */
      }, 8, ["model", "rules"]),
      vue.createElementVNode("view", { class: "mt-[60px] w-full" }, [
        vue.createVNode(_component_up_button, {
          type: "primary",
          text: "提交",
          shape: "square",
          onClick: $setup.onSubmit
        })
      ])
    ]);
  }
  const PagesAdminPublishPublish = /* @__PURE__ */ _export_sfc(_sfc_main$2, [["render", _sfc_render$1], ["__scopeId", "data-v-74ef52bf"], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/admin/publish/publish.vue"]]);
  function AMapWX(a) {
    this.key = a.key;
    this.requestConfig = { key: a.key, s: "rsx", platform: "WXJS", appname: a.key, sdkversion: "1.2.0", logversion: "2.0" };
    this.MeRequestConfig = { key: a.key, serviceName: "https://restapi.amap.com/rest/me" };
  }
  AMapWX.prototype.getWxLocation = function(a, b) {
    wx.getLocation({ type: "gcj02", success: function(c) {
      c = c.longitude + "," + c.latitude;
      wx.setStorage({ key: "userLocation", data: c });
      b(c);
    }, fail: function(c) {
      wx.getStorage({ key: "userLocation", success: function(d) {
        d.data && b(d.data);
      } });
      a.fail({ errCode: "0", errMsg: c.errMsg || "" });
    } });
  };
  AMapWX.prototype.getMEKeywordsSearch = function(a) {
    if (!a.options)
      return a.fail({ errCode: "0", errMsg: "缺少必要参数" });
    var b = a.options, c = this.MeRequestConfig, d = { key: c.key, s: "rsx", platform: "WXJS", appname: a.key, sdkversion: "1.2.0", logversion: "2.0" };
    b.layerId && (d.layerId = b.layerId);
    b.keywords && (d.keywords = b.keywords);
    b.city && (d.city = b.city);
    b.filter && (d.filter = b.filter);
    b.sortrule && (d.sortrule = b.sortrule);
    b.pageNum && (d.pageNum = b.pageNum);
    b.pageSize && (d.pageSize = b.pageSize);
    b.sig && (d.sig = b.sig);
    wx.request({ url: c.serviceName + "/cpoint/datasearch/local", data: d, method: "GET", header: { "content-type": "application/json" }, success: function(e) {
      (e = e.data) && e.status && "1" === e.status && 0 === e.code ? a.success(e.data) : a.fail({ errCode: "0", errMsg: e });
    }, fail: function(e) {
      a.fail({ errCode: "0", errMsg: e.errMsg || "" });
    } });
  };
  AMapWX.prototype.getMEIdSearch = function(a) {
    if (!a.options)
      return a.fail({ errCode: "0", errMsg: "缺少必要参数" });
    var b = a.options, c = this.MeRequestConfig, d = { key: c.key, s: "rsx", platform: "WXJS", appname: a.key, sdkversion: "1.2.0", logversion: "2.0" };
    b.layerId && (d.layerId = b.layerId);
    b.id && (d.id = b.id);
    b.sig && (d.sig = b.sig);
    wx.request({ url: c.serviceName + "/cpoint/datasearch/id", data: d, method: "GET", header: { "content-type": "application/json" }, success: function(e) {
      (e = e.data) && e.status && "1" === e.status && 0 === e.code ? a.success(e.data) : a.fail({ errCode: "0", errMsg: e });
    }, fail: function(e) {
      a.fail({ errCode: "0", errMsg: e.errMsg || "" });
    } });
  };
  AMapWX.prototype.getMEPolygonSearch = function(a) {
    if (!a.options)
      return a.fail({ errCode: "0", errMsg: "缺少必要参数" });
    var b = a.options, c = this.MeRequestConfig, d = { key: c.key, s: "rsx", platform: "WXJS", appname: a.key, sdkversion: "1.2.0", logversion: "2.0" };
    b.layerId && (d.layerId = b.layerId);
    b.keywords && (d.keywords = b.keywords);
    b.polygon && (d.polygon = b.polygon);
    b.filter && (d.filter = b.filter);
    b.sortrule && (d.sortrule = b.sortrule);
    b.pageNum && (d.pageNum = b.pageNum);
    b.pageSize && (d.pageSize = b.pageSize);
    b.sig && (d.sig = b.sig);
    wx.request({ url: c.serviceName + "/cpoint/datasearch/polygon", data: d, method: "GET", header: { "content-type": "application/json" }, success: function(e) {
      (e = e.data) && e.status && "1" === e.status && 0 === e.code ? a.success(e.data) : a.fail({ errCode: "0", errMsg: e });
    }, fail: function(e) {
      a.fail({ errCode: "0", errMsg: e.errMsg || "" });
    } });
  };
  AMapWX.prototype.getMEaroundSearch = function(a) {
    if (!a.options)
      return a.fail({ errCode: "0", errMsg: "缺少必要参数" });
    var b = a.options, c = this.MeRequestConfig, d = { key: c.key, s: "rsx", platform: "WXJS", appname: a.key, sdkversion: "1.2.0", logversion: "2.0" };
    b.layerId && (d.layerId = b.layerId);
    b.keywords && (d.keywords = b.keywords);
    b.center && (d.center = b.center);
    b.radius && (d.radius = b.radius);
    b.filter && (d.filter = b.filter);
    b.sortrule && (d.sortrule = b.sortrule);
    b.pageNum && (d.pageNum = b.pageNum);
    b.pageSize && (d.pageSize = b.pageSize);
    b.sig && (d.sig = b.sig);
    wx.request({ url: c.serviceName + "/cpoint/datasearch/around", data: d, method: "GET", header: { "content-type": "application/json" }, success: function(e) {
      (e = e.data) && e.status && "1" === e.status && 0 === e.code ? a.success(e.data) : a.fail({ errCode: "0", errMsg: e });
    }, fail: function(e) {
      a.fail({ errCode: "0", errMsg: e.errMsg || "" });
    } });
  };
  AMapWX.prototype.getGeo = function(a) {
    var b = this.requestConfig, c = a.options;
    b = { key: this.key, extensions: "all", s: b.s, platform: b.platform, appname: this.key, sdkversion: b.sdkversion, logversion: b.logversion };
    c.address && (b.address = c.address);
    c.city && (b.city = c.city);
    c.batch && (b.batch = c.batch);
    c.sig && (b.sig = c.sig);
    wx.request({ url: "https://restapi.amap.com/v3/geocode/geo", data: b, method: "GET", header: { "content-type": "application/json" }, success: function(d) {
      (d = d.data) && d.status && "1" === d.status ? a.success(d) : a.fail({
        errCode: "0",
        errMsg: d
      });
    }, fail: function(d) {
      a.fail({ errCode: "0", errMsg: d.errMsg || "" });
    } });
  };
  AMapWX.prototype.getRegeo = function(a) {
    function b(d) {
      var e = c.requestConfig;
      wx.request({ url: "https://restapi.amap.com/v3/geocode/regeo", data: { key: c.key, location: d, extensions: "all", s: e.s, platform: e.platform, appname: c.key, sdkversion: e.sdkversion, logversion: e.logversion }, method: "GET", header: { "content-type": "application/json" }, success: function(g) {
        if (g.data.status && "1" == g.data.status) {
          g = g.data.regeocode;
          var h = g.addressComponent, f = [], k = g.roads[0].name + "附近", m = d.split(",")[0], n = d.split(",")[1];
          if (g.pois && g.pois[0]) {
            k = g.pois[0].name + "附近";
            var l = g.pois[0].location;
            l && (m = parseFloat(l.split(",")[0]), n = parseFloat(l.split(",")[1]));
          }
          h.provice && f.push(h.provice);
          h.city && f.push(h.city);
          h.district && f.push(h.district);
          h.streetNumber && h.streetNumber.street && h.streetNumber.number ? (f.push(h.streetNumber.street), f.push(h.streetNumber.number)) : f.push(g.roads[0].name);
          f = f.join("");
          a.success([{ iconPath: a.iconPath, width: a.iconWidth, height: a.iconHeight, name: f, desc: k, longitude: m, latitude: n, id: 0, regeocodeData: g }]);
        } else
          a.fail({
            errCode: g.data.infocode,
            errMsg: g.data.info
          });
      }, fail: function(g) {
        a.fail({ errCode: "0", errMsg: g.errMsg || "" });
      } });
    }
    var c = this;
    a.location ? b(a.location) : c.getWxLocation(a, function(d) {
      b(d);
    });
  };
  AMapWX.prototype.getWeather = function(a) {
    function b(g) {
      var h = "base";
      a.type && "forecast" == a.type && (h = "all");
      wx.request({ url: "https://restapi.amap.com/v3/weather/weatherInfo", data: { key: d.key, city: g, extensions: h, s: e.s, platform: e.platform, appname: d.key, sdkversion: e.sdkversion, logversion: e.logversion }, method: "GET", header: { "content-type": "application/json" }, success: function(f) {
        if (f.data.status && "1" == f.data.status)
          if (f.data.lives) {
            if ((f = f.data.lives) && 0 < f.length) {
              f = f[0];
              var k = {
                city: { text: "城市", data: f.city },
                weather: { text: "天气", data: f.weather },
                temperature: { text: "温度", data: f.temperature },
                winddirection: { text: "风向", data: f.winddirection + "风" },
                windpower: { text: "风力", data: f.windpower + "级" },
                humidity: { text: "湿度", data: f.humidity + "%" }
              };
              k.liveData = f;
              a.success(k);
            }
          } else
            f.data.forecasts && f.data.forecasts[0] && a.success({ forecast: f.data.forecasts[0] });
        else
          a.fail({ errCode: f.data.infocode, errMsg: f.data.info });
      }, fail: function(f) {
        a.fail({ errCode: "0", errMsg: f.errMsg || "" });
      } });
    }
    function c(g) {
      wx.request({
        url: "https://restapi.amap.com/v3/geocode/regeo",
        data: { key: d.key, location: g, extensions: "all", s: e.s, platform: e.platform, appname: d.key, sdkversion: e.sdkversion, logversion: e.logversion },
        method: "GET",
        header: { "content-type": "application/json" },
        success: function(h) {
          if (h.data.status && "1" == h.data.status) {
            h = h.data.regeocode;
            if (h.addressComponent)
              var f = h.addressComponent.adcode;
            else
              h.aois && 0 < h.aois.length && (f = h.aois[0].adcode);
            b(f);
          } else
            a.fail({ errCode: h.data.infocode, errMsg: h.data.info });
        },
        fail: function(h) {
          a.fail({ errCode: "0", errMsg: h.errMsg || "" });
        }
      });
    }
    var d = this, e = d.requestConfig;
    a.city ? b(a.city) : d.getWxLocation(a, function(g) {
      c(g);
    });
  };
  AMapWX.prototype.getPoiAround = function(a) {
    function b(e) {
      e = { key: c.key, location: e, s: d.s, platform: d.platform, appname: c.key, sdkversion: d.sdkversion, logversion: d.logversion };
      a.querytypes && (e.types = a.querytypes);
      a.querykeywords && (e.keywords = a.querykeywords);
      wx.request({ url: "https://restapi.amap.com/v3/place/around", data: e, method: "GET", header: { "content-type": "application/json" }, success: function(g) {
        if (g.data.status && "1" == g.data.status) {
          if ((g = g.data) && g.pois) {
            for (var h = [], f = 0; f < g.pois.length; f++) {
              var k = 0 == f ? a.iconPathSelected : a.iconPath;
              h.push({ latitude: parseFloat(g.pois[f].location.split(",")[1]), longitude: parseFloat(g.pois[f].location.split(",")[0]), iconPath: k, width: 22, height: 32, id: f, name: g.pois[f].name, address: g.pois[f].address });
            }
            a.success({ markers: h, poisData: g.pois });
          }
        } else
          a.fail({ errCode: g.data.infocode, errMsg: g.data.info });
      }, fail: function(g) {
        a.fail({ errCode: "0", errMsg: g.errMsg || "" });
      } });
    }
    var c = this, d = c.requestConfig;
    a.location ? b(a.location) : c.getWxLocation(a, function(e) {
      b(e);
    });
  };
  AMapWX.prototype.getStaticmap = function(a) {
    function b(e) {
      c.push("location=" + e);
      a.zoom && c.push("zoom=" + a.zoom);
      a.size && c.push("size=" + a.size);
      a.scale && c.push("scale=" + a.scale);
      a.markers && c.push("markers=" + a.markers);
      a.labels && c.push("labels=" + a.labels);
      a.paths && c.push("paths=" + a.paths);
      a.traffic && c.push("traffic=" + a.traffic);
      e = "https://restapi.amap.com/v3/staticmap?" + c.join("&");
      a.success({ url: e });
    }
    var c = [];
    c.push("key=" + this.key);
    var d = this.requestConfig;
    c.push("s=" + d.s);
    c.push("platform=" + d.platform);
    c.push("appname=" + d.appname);
    c.push("sdkversion=" + d.sdkversion);
    c.push("logversion=" + d.logversion);
    a.location ? b(a.location) : this.getWxLocation(a, function(e) {
      b(e);
    });
  };
  AMapWX.prototype.getInputtips = function(a) {
    var b = Object.assign({}, this.requestConfig);
    a.location && (b.location = a.location);
    a.keywords && (b.keywords = a.keywords);
    a.type && (b.type = a.type);
    a.city && (b.city = a.city);
    a.citylimit && (b.citylimit = a.citylimit);
    wx.request({ url: "https://restapi.amap.com/v3/assistant/inputtips", data: b, method: "GET", header: { "content-type": "application/json" }, success: function(c) {
      c && c.data && c.data.tips && a.success({ tips: c.data.tips });
    }, fail: function(c) {
      a.fail({ errCode: "0", errMsg: c.errMsg || "" });
    } });
  };
  AMapWX.prototype.getDrivingRoute = function(a) {
    var b = Object.assign({}, this.requestConfig);
    a.origin && (b.origin = a.origin);
    a.destination && (b.destination = a.destination);
    a.strategy && (b.strategy = a.strategy);
    a.waypoints && (b.waypoints = a.waypoints);
    a.avoidpolygons && (b.avoidpolygons = a.avoidpolygons);
    a.avoidroad && (b.avoidroad = a.avoidroad);
    wx.request({ url: "https://restapi.amap.com/v3/direction/driving", data: b, method: "GET", header: { "content-type": "application/json" }, success: function(c) {
      c && c.data && c.data.route && a.success({
        paths: c.data.route.paths,
        taxi_cost: c.data.route.taxi_cost || ""
      });
    }, fail: function(c) {
      a.fail({ errCode: "0", errMsg: c.errMsg || "" });
    } });
  };
  AMapWX.prototype.getWalkingRoute = function(a) {
    var b = Object.assign({}, this.requestConfig);
    a.origin && (b.origin = a.origin);
    a.destination && (b.destination = a.destination);
    wx.request({ url: "https://restapi.amap.com/v3/direction/walking", data: b, method: "GET", header: { "content-type": "application/json" }, success: function(c) {
      c && c.data && c.data.route && a.success({ paths: c.data.route.paths });
    }, fail: function(c) {
      a.fail({ errCode: "0", errMsg: c.errMsg || "" });
    } });
  };
  AMapWX.prototype.getTransitRoute = function(a) {
    var b = Object.assign({}, this.requestConfig);
    a.origin && (b.origin = a.origin);
    a.destination && (b.destination = a.destination);
    a.strategy && (b.strategy = a.strategy);
    a.city && (b.city = a.city);
    a.cityd && (b.cityd = a.cityd);
    wx.request({ url: "https://restapi.amap.com/v3/direction/transit/integrated", data: b, method: "GET", header: { "content-type": "application/json" }, success: function(c) {
      c && c.data && c.data.route && (c = c.data.route, a.success({ distance: c.distance || "", taxi_cost: c.taxi_cost || "", transits: c.transits }));
    }, fail: function(c) {
      a.fail({ errCode: "0", errMsg: c.errMsg || "" });
    } });
  };
  AMapWX.prototype.getRidingRoute = function(a) {
    var b = Object.assign({}, this.requestConfig);
    a.origin && (b.origin = a.origin);
    a.destination && (b.destination = a.destination);
    wx.request({ url: "https://restapi.amap.com/v3/direction/riding", data: b, method: "GET", header: { "content-type": "application/json" }, success: function(c) {
      c && c.data && c.data.route && a.success({ paths: c.data.route.paths });
    }, fail: function(c) {
      a.fail({ errCode: "0", errMsg: c.errMsg || "" });
    } });
  };
  const _sfc_main$1 = {
    data() {
      return {
        longitude: 116.3912757,
        latitude: 39.906217,
        jump: 1,
        list: [],
        //附近地址列表
        loading: true,
        myAmapFun: "",
        mapObj: "",
        //地图对象
        locinx: "",
        location: "",
        //经纬度字符串
        history: [],
        // 搜索记录
        keyword: "",
        maptype: 1,
        page: 1,
        marker: [],
        activeValue: {}
      };
    },
    onLoad(e) {
      if (!e.lng) {
        let that = this;
        uni.getLocation({
          type: "gcj02",
          geocode: true,
          //设置该参数为true可直接获取经纬度及城市信息
          success: function(res) {
            that.longitude = res.longitude;
            that.latitude = res.latitude;
            that.location = `${res.latitude},${res.longitude}`;
            that.setMarker();
            formatAppLog("log", "at pages/map/search.vue:150", that.marker);
          },
          fail: function() {
            this.location = `${that.latitude},${that.longitude}`;
            uni.showToast({
              title: "获取地址失败，将导致部分功能不可用",
              icon: "none"
            });
          }
        });
      } else {
        this.longitude = e.longitude;
        this.latitude = e.latitude;
        this.location = `${this.latitude},${this.longitude}`;
      }
    },
    created: function() {
      var that = this;
      that.locinx = 0;
      that.mapObj = uni.createMapContext("myMap", this);
      formatAppLog("log", "at pages/map/search.vue:170", AMapWX);
      that.myAmapFun = new AMapWX({
        key: "2a5ab85b1dfdd1b7108567f17bb7e2ca"
        // 高德申请的web服务key
      });
      that.attachments();
    },
    methods: {
      // 选择定位坐标地址
      setpoi(e, inx) {
        this.locinx = inx;
        let lon = e.location.split(",");
        this.latitude = lon[1];
        this.longitude = lon[0];
        this.setMarker();
      },
      onClearInput() {
        this.keyword = "";
      },
      // 搜索选择
      seopoi(e) {
        var that = this;
        if (!e.location) {
          uni.showToast({
            title: "此地点不可用",
            icon: "none"
          });
          return;
        }
        let lon = e.location.split(",");
        this.latitude = lon[1];
        this.longitude = lon[0];
        this.page = 1;
        this.list.push(e);
        const val = this.history.find((k) => k.id == e.id);
        if (!val) {
          this.history.unshift(e);
          uni.setStorage({
            key: "locationHistory",
            data: this.history,
            success: function() {
              formatAppLog("log", "at pages/map/search.vue:212", "success");
            }
          });
        }
        that.location = e.location;
        that.attachments();
        this.locinx = 0;
        this.setMarker();
        this.maptype = 1;
        this.keyword = "";
      },
      // 搜索跳转
      opensea() {
        this.list = [];
        this.seolist = [];
        this.maptype = 2;
        let _this = this;
        uni.getStorage({
          key: "locationHistory",
          success: function(res) {
            _this.history = res.data;
            formatAppLog("log", "at pages/map/search.vue:233", _this.history, 5656);
          }
        });
      },
      // 搜索
      changeword() {
        var that = this;
        that.loading = true;
        that.seolist = [];
        let formData = {};
        if (that.Radius) {
          formData = {
            location: that.location,
            keywords: that.keyword,
            city: that.Radius,
            citylimit: true
          };
        } else {
          formData = {
            location: that.location,
            keywords: that.keyword
          };
        }
        that.myAmapFun.getInputtips({
          ...formData,
          success: function(data) {
            formatAppLog("log", "at pages/map/search.vue:259", data, "--1--");
            data.tips.forEach((item, index2) => {
              if (item.location != "" && item.district != "") {
                let province = "";
                if (item.district.match(/^(.*?省|.*?自治区)/)) {
                  province = item.district.match(/^(.*?省|.*?自治区)/)[0];
                }
                let city = "";
                if (item.district.replace(province, "").match(/^(.*?市|.*?地区)/)) {
                  city = item.district.replace(province, "").match(/^(.*?市|.*?地区)/)[0];
                }
                let district = "";
                if (district = item.district.replace(province + city, "").match(
                  /^.*?(区|县|镇)/
                )) {
                  district = item.district.replace(province + city, "").match(
                    /^.*?(区|县|镇)/
                  )[0];
                }
                that.seolist.push({
                  id: item.id,
                  name: item.name,
                  address: item.address,
                  location: item.location,
                  province,
                  city,
                  district,
                  adcode: item.adcode
                });
              }
            });
            formatAppLog("log", "at pages/map/search.vue:290", "data", that.seolist);
            that.count = data.count;
            that.loading = false;
            uni.hideLoading();
          },
          fail: function(info) {
            formatAppLog("log", "at pages/map/search.vue:297", info.errCode, 2);
            if (info.errCode == "10044") {
              formatAppLog("log", "at pages/map/search.vue:299", "######################");
              that.$u.toast("账号维度日调用量超出限制，超出部分的请求被拒绝。");
            }
          }
        });
      },
      // 确定地址
      fixAddress() {
        this.activeValue = this.list[this.locinx];
        formatAppLog("log", "at pages/map/search.vue:308", this.activeValue);
        let routes = getCurrentPages();
        let prevPage = routes[routes.length - 2];
        prevPage.data;
        this.$emit("select", this.activeValue);
        eventBus.emit("selectArea", this.activeValue);
        uni.navigateBack();
      },
      setMarker() {
        this.marker = [{
          id: 0,
          latitude: this.latitude,
          longitude: this.longitude,
          iconPath: iconImg,
          //显示的图标
          rotate: 0,
          // 旋转度数
          width: 30,
          //宽
          height: 30,
          //高
          //   title:'我在这里',//标注点名
          alpha: 0.5
          //透明度
        }];
      },
      isEmpty(obj) {
        return Object.keys(obj).length === 0;
      },
      Clearhistory() {
        let _this = this;
        uni.showModal({
          title: "提示",
          content: "确定清空全部历史记录？",
          success: function(res) {
            if (res.confirm) {
              uni.removeStorage({
                key: "locationHistory",
                success: function(res2) {
                  formatAppLog("log", "at pages/map/search.vue:343", "success");
                  _this.history = [];
                }
              });
            } else if (res.cancel) {
              formatAppLog("log", "at pages/map/search.vue:348", "用户点击取消");
            }
          }
        });
      },
      // 发生变化定位
      regionchangetab(e) {
        if (e.type == "end") {
          let location2 = [e.detail.centerLocation.longitude, e.detail.centerLocation.latitude];
          this.location = location2;
          this.page = 1;
          this.list = [];
          this.attachments();
        }
      },
      // 获取附近poi
      attachments() {
        var that = this;
        that.myAmapFun.getPoiAround({
          location: that.location,
          page: that.page,
          success: function(data) {
            if (data) {
              data.poisData.forEach((item, index2) => {
                that.list.push({
                  id: item.id,
                  name: item.name,
                  address: item.address,
                  location: item.location,
                  province: item.pname,
                  city: item.cityname,
                  district: item.adname,
                  pcode: item.pcode,
                  citycode: item.citycode,
                  adcode: item.adcode
                });
              });
              if (!that.list[0].pcode) {
                that.list[0].pcode = that.list[1].pcode;
                that.list[0].citycode = that.list[1].citycode;
              }
              that.count = data.count;
            }
            that.activeValue = that.list[0];
            that.loading = false;
            uni.hideLoading();
          },
          fail: function(info) {
            formatAppLog("log", "at pages/map/search.vue:399", info, "错误信息");
            if (info.errCode == "10044") {
              that.$u.toast("账号维度日调用量超出限制，超出部分的请求被拒绝。");
            }
          }
        });
      },
      // 下拉加载
      lower() {
        if (this.list.length != this.count) {
          this.page++;
          uni.showLoading({
            title: "加载中..."
          });
          this.attachments();
        }
      }
    }
  };
  function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_u_line = resolveEasycom(vue.resolveDynamicComponent("u-line"), __easycom_0$7);
    return vue.openBlock(), vue.createElementBlock("view", { class: "wraper-box" }, [
      $data.maptype == 1 ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 0,
        class: "map-container"
      }, [
        vue.createElementVNode("view", { class: "map-box" }, [
          vue.createElementVNode("map", {
            id: "myMap",
            longitude: $data.longitude,
            latitude: $data.latitude,
            scale: 15,
            markers: $data.marker,
            onRegionchange: _cache[0] || (_cache[0] = (...args) => $options.regionchangetab && $options.regionchangetab(...args)),
            style: { "height": "100%", "width": "100%" }
          }, [
            vue.createCommentVNode(` <cover-image\r
            :class="jump == 1 ? 'controls-play-img bounce-animation' : 'controls-play-img'"\r
            src="@/static/mine/map-inx.png"\r
          ></cover-image> `)
          ], 40, ["longitude", "latitude", "markers"])
        ]),
        vue.createElementVNode("view", { class: "sou-item-list" }, [
          vue.createElementVNode("view", {
            class: "u-search-box",
            onClick: _cache[1] || (_cache[1] = (...args) => $options.opensea && $options.opensea(...args))
          }, [
            vue.createElementVNode("view", { class: "search-min-box" }, [
              vue.createElementVNode("image", {
                src: "https://lbs.gtimg.com/visual/miniprogram-plugin/location-picker/assets/s_search@2x.png",
                mode: ""
              }),
              vue.createTextVNode(" 搜索地点 ")
            ])
          ]),
          vue.createElementVNode("view", { class: "list-item-name-box" }, [
            vue.createElementVNode("view", { class: "category-scroll-view" }, [
              vue.createElementVNode(
                "scroll-view",
                {
                  "scroll-y": "true",
                  class: "scroll-Y",
                  onScrolltolower: _cache[2] || (_cache[2] = (...args) => $options.lower && $options.lower(...args))
                },
                [
                  (vue.openBlock(true), vue.createElementBlock(
                    vue.Fragment,
                    null,
                    vue.renderList($data.list, (item, index2) => {
                      return vue.openBlock(), vue.createElementBlock("view", {
                        class: "scroll-view-item",
                        key: index2,
                        onClick: ($event) => $options.setpoi(item, index2)
                      }, [
                        vue.createElementVNode("view", { class: "poi-item-name" }, [
                          vue.createCommentVNode(' <image src="@/static/mine/item-inx.png" mode=""></image> '),
                          vue.createTextVNode(
                            " " + vue.toDisplayString(item.name),
                            1
                            /* TEXT */
                          )
                        ]),
                        vue.createElementVNode(
                          "view",
                          { class: "poi-address" },
                          vue.toDisplayString(item.address),
                          1
                          /* TEXT */
                        ),
                        $data.locinx == index2 ? (vue.openBlock(), vue.createElementBlock("view", {
                          key: 0,
                          class: "right-icon"
                        })) : vue.createCommentVNode("v-if", true)
                      ], 8, ["onClick"]);
                    }),
                    128
                    /* KEYED_FRAGMENT */
                  )),
                  $data.list.length == 0 ? (vue.openBlock(), vue.createElementBlock("view", {
                    key: 0,
                    class: "loading-box"
                  }, [
                    $data.loading ? (vue.openBlock(), vue.createElementBlock("view", {
                      key: 0,
                      class: "load-animation"
                    }, [
                      vue.createElementVNode("view", { class: "spinner" }),
                      vue.createElementVNode("view", { class: "txt-item" }, "加载中")
                    ])) : vue.createCommentVNode("v-if", true)
                  ])) : vue.createCommentVNode("v-if", true)
                ],
                32
                /* NEED_HYDRATION */
              )
            ])
          ]),
          vue.createElementVNode("view", { class: "but-box" }, [
            vue.createElementVNode("view", {
              class: "btn-location",
              onClick: _cache[3] || (_cache[3] = (...args) => $options.fixAddress && $options.fixAddress(...args))
            }, "确认选点")
          ])
        ])
      ])) : vue.createCommentVNode("v-if", true),
      $data.maptype == 2 ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 1,
        class: "map-min-2 relative"
      }, [
        vue.createElementVNode("view", { class: "map-min-2-search-box" }, [
          vue.withDirectives(vue.createElementVNode(
            "input",
            {
              "onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => $data.keyword = $event),
              placeholder: "搜索地点",
              onInput: _cache[5] || (_cache[5] = (...args) => $options.changeword && $options.changeword(...args)),
              onConfirm: _cache[6] || (_cache[6] = (...args) => $options.changeword && $options.changeword(...args)),
              class: "locationpicker-search-content-ipt"
            },
            null,
            544
            /* NEED_HYDRATION, NEED_PATCH */
          ), [
            [vue.vModelText, $data.keyword]
          ]),
          $data.keyword ? (vue.openBlock(), vue.createElementBlock("view", {
            key: 0,
            class: "locationpicker-search-clear",
            onClick: _cache[7] || (_cache[7] = (...args) => $options.onClearInput && $options.onClearInput(...args))
          }, [
            vue.createElementVNode("image", {
              src: "https://lbs.gtimg.com/visual/miniprogram-plugin/location-picker/assets/btn_close@2x.png",
              class: "locationpicker-search-clear-ipt",
              mode: ""
            })
          ])) : vue.createCommentVNode("v-if", true),
          vue.createElementVNode("view", { class: "locationpicker-search--content-btn-line" }),
          $data.keyword ? (vue.openBlock(), vue.createElementBlock("view", {
            key: 1,
            class: "locationpicker-search-content-btn",
            onClick: _cache[8] || (_cache[8] = (...args) => $options.changeword && $options.changeword(...args))
          }, "搜索")) : vue.createCommentVNode("v-if", true),
          !$data.keyword ? (vue.openBlock(), vue.createElementBlock("view", {
            key: 2,
            class: "locationpicker-search-content-btn",
            onClick: _cache[9] || (_cache[9] = ($event) => $data.maptype = 1)
          }, "返回")) : vue.createCommentVNode("v-if", true)
        ]),
        vue.createVNode(_component_u_line),
        vue.createElementVNode("scroll-view", {
          "scroll-y": "true",
          class: "scroll-Y"
        }, [
          _ctx.seolist.length && $data.keyword ? (vue.openBlock(true), vue.createElementBlock(
            vue.Fragment,
            { key: 0 },
            vue.renderList(_ctx.seolist, (item, index2) => {
              return vue.openBlock(), vue.createElementBlock("view", {
                class: "scroll-view-item",
                key: index2,
                onClick: ($event) => $options.seopoi(item, index2)
              }, [
                vue.createElementVNode("view", { class: "poi-item-name" }, [
                  vue.createCommentVNode(' <image src="@/static/mine/item-inx.png" mode=""></image> '),
                  vue.createTextVNode(
                    " " + vue.toDisplayString(item.name),
                    1
                    /* TEXT */
                  )
                ]),
                item.address.length ? (vue.openBlock(), vue.createElementBlock(
                  "view",
                  {
                    key: 0,
                    class: "poi-address"
                  },
                  vue.toDisplayString(item.address),
                  1
                  /* TEXT */
                )) : vue.createCommentVNode("v-if", true)
              ], 8, ["onClick"]);
            }),
            128
            /* KEYED_FRAGMENT */
          )) : vue.createCommentVNode("v-if", true),
          _ctx.seolist.length == 0 && $data.keyword != "" ? (vue.openBlock(), vue.createElementBlock("view", {
            key: 1,
            class: "loading-box"
          }, [
            $data.loading ? (vue.openBlock(), vue.createElementBlock("view", {
              key: 0,
              class: "load-animation"
            }, [
              vue.createElementVNode("view", { class: "spinner" }),
              vue.createElementVNode("view", { class: "txt-item" }, "加载中")
            ])) : vue.createCommentVNode("v-if", true),
            !$data.loading && _ctx.seolist.length == 0 ? (vue.openBlock(), vue.createElementBlock("view", {
              key: 1,
              class: "empty-box"
            }, [
              vue.createElementVNode("view", { class: "value-txt-box-2" }, "没有搜索到数据")
            ])) : vue.createCommentVNode("v-if", true)
          ])) : vue.createCommentVNode("v-if", true),
          vue.createCommentVNode(" 历史搜索记录 "),
          $data.history.length == 0 && $data.keyword == "" ? (vue.openBlock(), vue.createElementBlock("view", {
            key: 2,
            class: "history-item-box"
          }, [
            vue.createElementVNode("view", { class: "empty-box" }, [
              vue.createElementVNode("view", { class: "value-txt-box-1" }, "还没有历史记录"),
              vue.createElementVNode("view", { class: "value-txt-box-2" }, "快来体验世界吧")
            ])
          ])) : vue.createCommentVNode("v-if", true),
          $data.history.length > 0 && $data.keyword == "" ? (vue.openBlock(), vue.createElementBlock("view", {
            key: 3,
            class: "history-item-box"
          }, [
            (vue.openBlock(true), vue.createElementBlock(
              vue.Fragment,
              null,
              vue.renderList($data.history, (item, index2) => {
                return vue.openBlock(), vue.createElementBlock("view", {
                  class: "scroll-view-item",
                  key: index2,
                  onClick: ($event) => $options.seopoi(item, index2)
                }, [
                  vue.createElementVNode("view", { class: "poi-item-name" }, [
                    vue.createCommentVNode(' <image src="/static/Invite/item-inx.png" mode=""></image> '),
                    vue.createTextVNode(
                      " " + vue.toDisplayString(item.name),
                      1
                      /* TEXT */
                    )
                  ]),
                  item.address.length ? (vue.openBlock(), vue.createElementBlock(
                    "view",
                    {
                      key: 0,
                      class: "poi-address"
                    },
                    vue.toDisplayString(item.address),
                    1
                    /* TEXT */
                  )) : vue.createCommentVNode("v-if", true)
                ], 8, ["onClick"]);
              }),
              128
              /* KEYED_FRAGMENT */
            )),
            $data.history.length > 0 ? (vue.openBlock(), vue.createElementBlock("view", {
              key: 0,
              class: "item-but-box"
            }, [
              vue.createElementVNode("view", {
                class: "locationpicker-clear-history-btn",
                onClick: _cache[10] || (_cache[10] = (...args) => $options.Clearhistory && $options.Clearhistory(...args))
              }, "清空历史记录")
            ])) : vue.createCommentVNode("v-if", true)
          ])) : vue.createCommentVNode("v-if", true)
        ])
      ])) : vue.createCommentVNode("v-if", true)
    ]);
  }
  const PagesMapSearch = /* @__PURE__ */ _export_sfc(_sfc_main$1, [["render", _sfc_render], ["__scopeId", "data-v-63ffba88"], ["__file", "C:/Users/25576/Desktop/code/ds-move/pages/map/search.vue"]]);
  __definePage("pages/login/role", PagesLoginRole);
  __definePage("pages/home/index", PagesHomeIndex);
  __definePage("pages/my/index", PagesMyIndex);
  __definePage("pages/login/index", PagesLoginIndex);
  __definePage("pages/login/register", PagesLoginRegister);
  __definePage("pages/login/forget", PagesLoginForget);
  __definePage("pages/my/changePhone", PagesMyChangePhone);
  __definePage("pages/control/index", PagesControlIndex);
  __definePage("pages/control/archives", PagesControlArchives);
  __definePage("pages/control/qrcode", PagesControlQrcode);
  __definePage("pages/message/index", PagesMessageIndex);
  __definePage("pages/message/detail", PagesMessageDetail);
  __definePage("pages/signIn/signIn", PagesSignInSignIn);
  __definePage("pages/signIn/index", PagesSignInIndex);
  __definePage("pages/signIn/detail", PagesSignInDetail);
  __definePage("pages/signIn/apply", PagesSignInApply);
  __definePage("pages/leave/index", PagesLeaveIndex);
  __definePage("pages/leave/apply", PagesLeaveApply);
  __definePage("pages/leave/detail", PagesLeaveDetail);
  __definePage("pages/call/index", PagesCallIndex);
  __definePage("pages/check/index", PagesCheckIndex);
  __definePage("pages/check/detail", PagesCheckDetail);
  __definePage("pages/check/finish", PagesCheckFinish);
  __definePage("pages/leave/list", PagesLeaveList);
  __definePage("pages/call/list", PagesCallList);
  __definePage("pages/call/add", PagesCallAdd);
  __definePage("pages/call/evaluate", PagesCallEvaluate);
  __definePage("pages/call/detail", PagesCallDetail);
  __definePage("pages/check/list", PagesCheckList);
  __definePage("pages/user/case/index", PagesUserCaseIndex);
  __definePage("pages/user/case/detail", PagesUserCaseDetail);
  __definePage("pages/user/learn/index", PagesUserLearnIndex);
  __definePage("pages/user/learn/answer", PagesUserLearnAnswer);
  __definePage("pages/user/learn/result", PagesUserLearnResult);
  __definePage("pages/user/law/index", PagesUserLawIndex);
  __definePage("pages/user/law/detail", PagesUserLawDetail);
  __definePage("pages/user/activity/index", PagesUserActivityIndex);
  __definePage("pages/user/activity/detail", PagesUserActivityDetail);
  __definePage("pages/user/activity/finish", PagesUserActivityFinish);
  __definePage("pages/user/trace/index", PagesUserTraceIndex);
  __definePage("pages/user/trace/apply", PagesUserTraceApply);
  __definePage("pages/admin/exceptionReport/index", PagesAdminExceptionReportIndex);
  __definePage("pages/admin/touchWarn/index", PagesAdminTouchWarnIndex);
  __definePage("pages/admin/appeal/index", PagesAdminAppealIndex);
  __definePage("pages/admin/appeal/detail", PagesAdminAppealDetail);
  __definePage("pages/admin/publish/index", PagesAdminPublishIndex);
  __definePage("pages/admin/publish/publish", PagesAdminPublishPublish);
  __definePage("pages/map/index", PagesMapIndex);
  __definePage("pages/map/search", PagesMapSearch);
  const _sfc_main = {
    onLaunch: function() {
      formatAppLog("log", "at App.vue:4", "App Launch");
    },
    onShow: function() {
      formatAppLog("log", "at App.vue:7", "App Show");
    },
    onHide: function() {
      formatAppLog("log", "at App.vue:10", "App Hide");
    }
  };
  const App = /* @__PURE__ */ _export_sfc(_sfc_main, [["__file", "C:/Users/25576/Desktop/code/ds-move/App.vue"]]);
  const suspectProtoRx = /"(?:_|\\u0{2}5[Ff]){2}(?:p|\\u0{2}70)(?:r|\\u0{2}72)(?:o|\\u0{2}6[Ff])(?:t|\\u0{2}74)(?:o|\\u0{2}6[Ff])(?:_|\\u0{2}5[Ff]){2}"\s*:/;
  const suspectConstructorRx = /"(?:c|\\u0063)(?:o|\\u006[Ff])(?:n|\\u006[Ee])(?:s|\\u0073)(?:t|\\u0074)(?:r|\\u0072)(?:u|\\u0075)(?:c|\\u0063)(?:t|\\u0074)(?:o|\\u006[Ff])(?:r|\\u0072)"\s*:/;
  const JsonSigRx = /^\s*["[{]|^\s*-?\d{1,16}(\.\d{1,17})?([Ee][+-]?\d+)?\s*$/;
  function jsonParseTransform(key, value2) {
    if (key === "__proto__" || key === "constructor" && value2 && typeof value2 === "object" && "prototype" in value2) {
      warnKeyDropped(key);
      return;
    }
    return value2;
  }
  function warnKeyDropped(key) {
    formatAppLog("warn", "at node_modules/destr/dist/index.mjs:12", `[destr] Dropping "${key}" key to prevent prototype pollution.`);
  }
  function destr(value2, options = {}) {
    if (typeof value2 !== "string") {
      return value2;
    }
    const _value = value2.trim();
    if (
      // eslint-disable-next-line unicorn/prefer-at
      value2[0] === '"' && value2.endsWith('"') && !value2.includes("\\")
    ) {
      return _value.slice(1, -1);
    }
    if (_value.length <= 9) {
      const _lval = _value.toLowerCase();
      if (_lval === "true") {
        return true;
      }
      if (_lval === "false") {
        return false;
      }
      if (_lval === "undefined") {
        return void 0;
      }
      if (_lval === "null") {
        return null;
      }
      if (_lval === "nan") {
        return Number.NaN;
      }
      if (_lval === "infinity") {
        return Number.POSITIVE_INFINITY;
      }
      if (_lval === "-infinity") {
        return Number.NEGATIVE_INFINITY;
      }
    }
    if (!JsonSigRx.test(value2)) {
      if (options.strict) {
        throw new SyntaxError("[destr] Invalid JSON");
      }
      return value2;
    }
    try {
      if (suspectProtoRx.test(value2) || suspectConstructorRx.test(value2)) {
        if (options.strict) {
          throw new Error("[destr] Possible prototype pollution");
        }
        return JSON.parse(value2, jsonParseTransform);
      }
      return JSON.parse(value2);
    } catch (error2) {
      if (options.strict) {
        throw error2;
      }
      return value2;
    }
  }
  function get(obj, path) {
    if (obj == null)
      return void 0;
    let value2 = obj;
    for (let i = 0; i < path.length; i++) {
      if (value2 == null || value2[path[i]] == null)
        return void 0;
      value2 = value2[path[i]];
    }
    return value2;
  }
  function set(obj, value2, path) {
    if (path.length === 0)
      return value2;
    const idx = path[0];
    if (path.length > 1) {
      value2 = set(
        typeof obj !== "object" || obj === null || !Object.prototype.hasOwnProperty.call(obj, idx) ? Number.isInteger(Number(path[1])) ? [] : {} : obj[idx],
        value2,
        Array.prototype.slice.call(path, 1)
      );
    }
    if (Number.isInteger(Number(idx)) && Array.isArray(obj))
      return obj.slice()[idx];
    return Object.assign({}, obj, { [idx]: value2 });
  }
  function unset(obj, path) {
    if (obj == null || path.length === 0)
      return obj;
    if (path.length === 1) {
      if (obj == null)
        return obj;
      if (Number.isInteger(path[0]) && Array.isArray(obj))
        return Array.prototype.slice.call(obj, 0).splice(path[0], 1);
      const result = {};
      for (const p in obj)
        result[p] = obj[p];
      delete result[path[0]];
      return result;
    }
    if (obj[path[0]] == null) {
      if (Number.isInteger(path[0]) && Array.isArray(obj))
        return Array.prototype.concat.call([], obj);
      const result = {};
      for (const p in obj)
        result[p] = obj[p];
      return result;
    }
    return set(
      obj,
      unset(
        obj[path[0]],
        Array.prototype.slice.call(path, 1)
      ),
      [path[0]]
    );
  }
  function deepPickUnsafe(obj, paths) {
    return paths.map((p) => p.split(".")).map((p) => [p, get(obj, p)]).filter((t) => t[1] !== void 0).reduce((acc, cur) => set(acc, cur[1], cur[0]), {});
  }
  function deepOmitUnsafe(obj, paths) {
    return paths.map((p) => p.split(".")).reduce((acc, cur) => unset(acc, cur), obj);
  }
  function hydrateStore(store, {
    storage,
    serializer,
    key,
    debug,
    pick,
    omit,
    beforeHydrate,
    afterHydrate
  }, context, runHooks = true) {
    try {
      if (runHooks)
        beforeHydrate == null ? void 0 : beforeHydrate(context);
      const fromStorage = storage.getItem(key);
      if (fromStorage) {
        const deserialized = serializer.deserialize(fromStorage);
        const picked = pick ? deepPickUnsafe(deserialized, pick) : deserialized;
        const omitted = omit ? deepOmitUnsafe(picked, omit) : picked;
        store.$patch(omitted);
      }
      if (runHooks)
        afterHydrate == null ? void 0 : afterHydrate(context);
    } catch (error2) {
      if (debug)
        formatAppLog("error", "at node_modules/pinia-plugin-persistedstate/dist/index.js:30", "[pinia-plugin-persistedstate]", error2);
    }
  }
  function persistState(state, {
    storage,
    serializer,
    key,
    debug,
    pick,
    omit
  }) {
    try {
      const picked = pick ? deepPickUnsafe(state, pick) : state;
      const omitted = omit ? deepOmitUnsafe(picked, omit) : picked;
      const toStorage = serializer.serialize(omitted);
      storage.setItem(key, toStorage);
    } catch (error2) {
      if (debug)
        formatAppLog("error", "at node_modules/pinia-plugin-persistedstate/dist/index.js:48", "[pinia-plugin-persistedstate]", error2);
    }
  }
  function createPersistence(context, optionsParser, auto) {
    const { pinia: pinia2, store, options: { persist = auto } } = context;
    if (!persist)
      return;
    if (!(store.$id in pinia2.state.value)) {
      const originalStore = pinia2._s.get(store.$id.replace("__hot:", ""));
      if (originalStore)
        Promise.resolve().then(() => originalStore.$persist());
      return;
    }
    const persistenceOptions = Array.isArray(persist) ? persist : persist === true ? [{}] : [persist];
    const persistences = persistenceOptions.map(optionsParser);
    store.$hydrate = ({ runHooks = true } = {}) => {
      persistences.forEach((p) => {
        hydrateStore(store, p, context, runHooks);
      });
    };
    store.$persist = () => {
      persistences.forEach((p) => {
        persistState(store.$state, p);
      });
    };
    persistences.forEach((p) => {
      hydrateStore(store, p, context);
      store.$subscribe(
        (_mutation, state) => persistState(state, p),
        { detached: true }
      );
    });
  }
  function createPersistedState(options = {}) {
    return function(context) {
      createPersistence(
        context,
        (p) => ({
          key: (options.key ? options.key : (x) => x)(p.key ?? context.store.$id),
          debug: p.debug ?? options.debug ?? false,
          serializer: p.serializer ?? options.serializer ?? {
            serialize: (data) => JSON.stringify(data),
            deserialize: (data) => destr(data)
          },
          storage: p.storage ?? options.storage ?? window.localStorage,
          beforeHydrate: p.beforeHydrate,
          afterHydrate: p.afterHydrate,
          pick: p.pick,
          omit: p.omit
        }),
        options.auto ?? false
      );
    };
  }
  var src_default = createPersistedState();
  const pinia = createPinia();
  pinia.use(src_default);
  const { toString } = Object.prototype;
  function isArray(val) {
    return toString.call(val) === "[object Array]";
  }
  function isObject(val) {
    return val !== null && typeof val === "object";
  }
  function isDate(val) {
    return toString.call(val) === "[object Date]";
  }
  function isURLSearchParams(val) {
    return typeof URLSearchParams !== "undefined" && val instanceof URLSearchParams;
  }
  function forEach(obj, fn) {
    if (obj === null || typeof obj === "undefined") {
      return;
    }
    if (typeof obj !== "object") {
      obj = [obj];
    }
    if (isArray(obj)) {
      for (let i = 0, l = obj.length; i < l; i++) {
        fn.call(null, obj[i], i, obj);
      }
    } else {
      for (const key in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, key)) {
          fn.call(null, obj[key], key, obj);
        }
      }
    }
  }
  function isPlainObject(obj) {
    return Object.prototype.toString.call(obj) === "[object Object]";
  }
  function deepMerge() {
    const result = {};
    function assignValue(val, key) {
      if (typeof result[key] === "object" && typeof val === "object") {
        result[key] = deepMerge(result[key], val);
      } else if (typeof val === "object") {
        result[key] = deepMerge({}, val);
      } else {
        result[key] = val;
      }
    }
    for (let i = 0, l = arguments.length; i < l; i++) {
      forEach(arguments[i], assignValue);
    }
    return result;
  }
  function isUndefined(val) {
    return typeof val === "undefined";
  }
  function encode(val) {
    return encodeURIComponent(val).replace(/%40/gi, "@").replace(/%3A/gi, ":").replace(/%24/g, "$").replace(/%2C/gi, ",").replace(/%20/g, "+").replace(/%5B/gi, "[").replace(/%5D/gi, "]");
  }
  function buildURL(url2, params) {
    if (!params) {
      return url2;
    }
    let serializedParams;
    if (isURLSearchParams(params)) {
      serializedParams = params.toString();
    } else {
      const parts = [];
      forEach(params, (val, key) => {
        if (val === null || typeof val === "undefined") {
          return;
        }
        if (isArray(val)) {
          key = `${key}[]`;
        } else {
          val = [val];
        }
        forEach(val, (v) => {
          if (isDate(v)) {
            v = v.toISOString();
          } else if (isObject(v)) {
            v = JSON.stringify(v);
          }
          parts.push(`${encode(key)}=${encode(v)}`);
        });
      });
      serializedParams = parts.join("&");
    }
    if (serializedParams) {
      const hashmarkIndex = url2.indexOf("#");
      if (hashmarkIndex !== -1) {
        url2 = url2.slice(0, hashmarkIndex);
      }
      url2 += (url2.indexOf("?") === -1 ? "?" : "&") + serializedParams;
    }
    return url2;
  }
  function isAbsoluteURL(url2) {
    return /^([a-z][a-z\d+\-.]*:)?\/\//i.test(url2);
  }
  function combineURLs(baseURL, relativeURL) {
    return relativeURL ? `${baseURL.replace(/\/+$/, "")}/${relativeURL.replace(/^\/+/, "")}` : baseURL;
  }
  function buildFullPath(baseURL, requestedURL) {
    if (baseURL && !isAbsoluteURL(requestedURL)) {
      return combineURLs(baseURL, requestedURL);
    }
    return requestedURL;
  }
  function settle(resolve, reject, response) {
    const { validateStatus } = response.config;
    const status = response.statusCode;
    if (status && (!validateStatus || validateStatus(status))) {
      resolve(response);
    } else {
      reject(response);
    }
  }
  const mergeKeys$1 = (keys, config2) => {
    const config3 = {};
    keys.forEach((prop) => {
      if (!isUndefined(config2[prop])) {
        config3[prop] = config2[prop];
      }
    });
    return config3;
  };
  const adapter = (config2) => new Promise((resolve, reject) => {
    const fullPath = buildURL(buildFullPath(config2.baseURL, config2.url), config2.params);
    const _config = {
      url: fullPath,
      header: config2.header,
      complete: (response) => {
        config2.fullPath = fullPath;
        response.config = config2;
        try {
          if (typeof response.data === "string") {
            response.data = JSON.parse(response.data);
          }
        } catch (e) {
        }
        settle(resolve, reject, response);
      }
    };
    let requestTask;
    if (config2.method === "UPLOAD") {
      delete _config.header["content-type"];
      delete _config.header["Content-Type"];
      const otherConfig = {
        filePath: config2.filePath,
        name: config2.name
      };
      const optionalKeys = [
        "files",
        "timeout",
        "formData"
      ];
      requestTask = uni.uploadFile({ ..._config, ...otherConfig, ...mergeKeys$1(optionalKeys, config2) });
    } else if (config2.method === "DOWNLOAD") {
      if (!isUndefined(config2.timeout)) {
        _config.timeout = config2.timeout;
      }
      requestTask = uni.downloadFile(_config);
    } else {
      const optionalKeys = [
        "data",
        "method",
        "timeout",
        "dataType",
        "responseType",
        "sslVerify",
        "firstIpv4"
      ];
      requestTask = uni.request({ ..._config, ...mergeKeys$1(optionalKeys, config2) });
    }
    if (config2.getTask) {
      config2.getTask(requestTask, config2);
    }
  });
  const dispatchRequest = (config2) => adapter(config2);
  function InterceptorManager() {
    this.handlers = [];
  }
  InterceptorManager.prototype.use = function use(fulfilled, rejected) {
    this.handlers.push({
      fulfilled,
      rejected
    });
    return this.handlers.length - 1;
  };
  InterceptorManager.prototype.eject = function eject(id) {
    if (this.handlers[id]) {
      this.handlers[id] = null;
    }
  };
  InterceptorManager.prototype.forEach = function forEach2(fn) {
    this.handlers.forEach((h) => {
      if (h !== null) {
        fn(h);
      }
    });
  };
  const mergeKeys = (keys, globalsConfig, config2) => {
    const config3 = {};
    keys.forEach((prop) => {
      if (!isUndefined(config2[prop])) {
        config3[prop] = config2[prop];
      } else if (!isUndefined(globalsConfig[prop])) {
        config3[prop] = globalsConfig[prop];
      }
    });
    return config3;
  };
  const mergeConfig = (globalsConfig, config2 = {}) => {
    const method = config2.method || globalsConfig.method || "GET";
    let config3 = {
      baseURL: globalsConfig.baseURL || "",
      method,
      url: config2.url || "",
      params: config2.params || {},
      custom: { ...globalsConfig.custom || {}, ...config2.custom || {} },
      header: deepMerge(globalsConfig.header || {}, config2.header || {})
    };
    const defaultToConfig2Keys = ["getTask", "validateStatus"];
    config3 = { ...config3, ...mergeKeys(defaultToConfig2Keys, globalsConfig, config2) };
    if (method === "DOWNLOAD") {
      if (!isUndefined(config2.timeout)) {
        config3.timeout = config2.timeout;
      } else if (!isUndefined(globalsConfig.timeout)) {
        config3.timeout = globalsConfig.timeout;
      }
    } else if (method === "UPLOAD") {
      delete config3.header["content-type"];
      delete config3.header["Content-Type"];
      const uploadKeys = [
        "files",
        "filePath",
        "name",
        "timeout",
        "formData"
      ];
      uploadKeys.forEach((prop) => {
        if (!isUndefined(config2[prop])) {
          config3[prop] = config2[prop];
        }
      });
      if (isUndefined(config3.timeout) && !isUndefined(globalsConfig.timeout)) {
        config3.timeout = globalsConfig.timeout;
      }
    } else {
      const defaultsKeys = [
        "data",
        "timeout",
        "dataType",
        "responseType",
        "sslVerify",
        "firstIpv4"
      ];
      config3 = { ...config3, ...mergeKeys(defaultsKeys, globalsConfig, config2) };
    }
    return config3;
  };
  const defaults = {
    baseURL: "",
    header: {},
    method: "GET",
    dataType: "json",
    responseType: "text",
    custom: {},
    timeout: 6e4,
    sslVerify: true,
    firstIpv4: false,
    validateStatus: function validateStatus(status) {
      return status >= 200 && status < 300;
    }
  };
  var clone = function() {
    function _instanceof(obj, type2) {
      return type2 != null && obj instanceof type2;
    }
    var nativeMap;
    try {
      nativeMap = Map;
    } catch (_) {
      nativeMap = function() {
      };
    }
    var nativeSet;
    try {
      nativeSet = Set;
    } catch (_) {
      nativeSet = function() {
      };
    }
    var nativePromise;
    try {
      nativePromise = Promise;
    } catch (_) {
      nativePromise = function() {
      };
    }
    function clone2(parent, circular, depth, prototype, includeNonEnumerable) {
      if (typeof circular === "object") {
        depth = circular.depth;
        prototype = circular.prototype;
        includeNonEnumerable = circular.includeNonEnumerable;
        circular = circular.circular;
      }
      var allParents = [];
      var allChildren = [];
      var useBuffer = typeof Buffer != "undefined";
      if (typeof circular == "undefined")
        circular = true;
      if (typeof depth == "undefined")
        depth = Infinity;
      function _clone(parent2, depth2) {
        if (parent2 === null)
          return null;
        if (depth2 === 0)
          return parent2;
        var child;
        var proto2;
        if (typeof parent2 != "object") {
          return parent2;
        }
        if (_instanceof(parent2, nativeMap)) {
          child = new nativeMap();
        } else if (_instanceof(parent2, nativeSet)) {
          child = new nativeSet();
        } else if (_instanceof(parent2, nativePromise)) {
          child = new nativePromise(function(resolve, reject) {
            parent2.then(function(value2) {
              resolve(_clone(value2, depth2 - 1));
            }, function(err) {
              reject(_clone(err, depth2 - 1));
            });
          });
        } else if (clone2.__isArray(parent2)) {
          child = [];
        } else if (clone2.__isRegExp(parent2)) {
          child = new RegExp(parent2.source, __getRegExpFlags(parent2));
          if (parent2.lastIndex)
            child.lastIndex = parent2.lastIndex;
        } else if (clone2.__isDate(parent2)) {
          child = new Date(parent2.getTime());
        } else if (useBuffer && Buffer.isBuffer(parent2)) {
          if (Buffer.from) {
            child = Buffer.from(parent2);
          } else {
            child = new Buffer(parent2.length);
            parent2.copy(child);
          }
          return child;
        } else if (_instanceof(parent2, Error)) {
          child = Object.create(parent2);
        } else {
          if (typeof prototype == "undefined") {
            proto2 = Object.getPrototypeOf(parent2);
            child = Object.create(proto2);
          } else {
            child = Object.create(prototype);
            proto2 = prototype;
          }
        }
        if (circular) {
          var index2 = allParents.indexOf(parent2);
          if (index2 != -1) {
            return allChildren[index2];
          }
          allParents.push(parent2);
          allChildren.push(child);
        }
        if (_instanceof(parent2, nativeMap)) {
          parent2.forEach(function(value2, key) {
            var keyChild = _clone(key, depth2 - 1);
            var valueChild = _clone(value2, depth2 - 1);
            child.set(keyChild, valueChild);
          });
        }
        if (_instanceof(parent2, nativeSet)) {
          parent2.forEach(function(value2) {
            var entryChild = _clone(value2, depth2 - 1);
            child.add(entryChild);
          });
        }
        for (var i in parent2) {
          var attrs = Object.getOwnPropertyDescriptor(parent2, i);
          if (attrs) {
            child[i] = _clone(parent2[i], depth2 - 1);
          }
          try {
            var objProperty = Object.getOwnPropertyDescriptor(parent2, i);
            if (objProperty.set === "undefined") {
              continue;
            }
            child[i] = _clone(parent2[i], depth2 - 1);
          } catch (e) {
            if (e instanceof TypeError) {
              continue;
            } else if (e instanceof ReferenceError) {
              continue;
            }
          }
        }
        if (Object.getOwnPropertySymbols) {
          var symbols = Object.getOwnPropertySymbols(parent2);
          for (var i = 0; i < symbols.length; i++) {
            var symbol = symbols[i];
            var descriptor = Object.getOwnPropertyDescriptor(parent2, symbol);
            if (descriptor && !descriptor.enumerable && !includeNonEnumerable) {
              continue;
            }
            child[symbol] = _clone(parent2[symbol], depth2 - 1);
            Object.defineProperty(child, symbol, descriptor);
          }
        }
        if (includeNonEnumerable) {
          var allPropertyNames = Object.getOwnPropertyNames(parent2);
          for (var i = 0; i < allPropertyNames.length; i++) {
            var propertyName = allPropertyNames[i];
            var descriptor = Object.getOwnPropertyDescriptor(parent2, propertyName);
            if (descriptor && descriptor.enumerable) {
              continue;
            }
            child[propertyName] = _clone(parent2[propertyName], depth2 - 1);
            Object.defineProperty(child, propertyName, descriptor);
          }
        }
        return child;
      }
      return _clone(parent, depth);
    }
    clone2.clonePrototype = function clonePrototype(parent) {
      if (parent === null)
        return null;
      var c = function() {
      };
      c.prototype = parent;
      return new c();
    };
    function __objToStr(o) {
      return Object.prototype.toString.call(o);
    }
    clone2.__objToStr = __objToStr;
    function __isDate(o) {
      return typeof o === "object" && __objToStr(o) === "[object Date]";
    }
    clone2.__isDate = __isDate;
    function __isArray(o) {
      return typeof o === "object" && __objToStr(o) === "[object Array]";
    }
    clone2.__isArray = __isArray;
    function __isRegExp(o) {
      return typeof o === "object" && __objToStr(o) === "[object RegExp]";
    }
    clone2.__isRegExp = __isRegExp;
    function __getRegExpFlags(re) {
      var flags = "";
      if (re.global)
        flags += "g";
      if (re.ignoreCase)
        flags += "i";
      if (re.multiline)
        flags += "m";
      return flags;
    }
    clone2.__getRegExpFlags = __getRegExpFlags;
    return clone2;
  }();
  let Request$1 = class Request {
    /**
    * @param {Object} arg - 全局配置
    * @param {String} arg.baseURL - 全局根路径
    * @param {Object} arg.header - 全局header
    * @param {String} arg.method = [GET|POST|PUT|DELETE|CONNECT|HEAD|OPTIONS|TRACE] - 全局默认请求方式
    * @param {String} arg.dataType = [json] - 全局默认的dataType
    * @param {String} arg.responseType = [text|arraybuffer] - 全局默认的responseType。支付宝小程序不支持
    * @param {Object} arg.custom - 全局默认的自定义参数
    * @param {Number} arg.timeout - 全局默认的超时时间，单位 ms。默认60000。H5(HBuilderX 2.9.9+)、APP(HBuilderX 2.9.9+)、微信小程序（2.10.0）、支付宝小程序
    * @param {Boolean} arg.sslVerify - 全局默认的是否验证 ssl 证书。默认true.仅App安卓端支持（HBuilderX 2.3.3+）
    * @param {Boolean} arg.withCredentials - 全局默认的跨域请求时是否携带凭证（cookies）。默认false。仅H5支持（HBuilderX 2.6.15+）
    * @param {Boolean} arg.firstIpv4 - 全DNS解析时优先使用ipv4。默认false。仅 App-Android 支持 (HBuilderX 2.8.0+)
    * @param {Function(statusCode):Boolean} arg.validateStatus - 全局默认的自定义验证器。默认statusCode >= 200 && statusCode < 300
    */
    constructor(arg = {}) {
      if (!isPlainObject(arg)) {
        arg = {};
        formatAppLog("warn", "at uni_modules/uview-plus/libs/luch-request/core/Request.js:39", "设置全局参数必须接收一个Object");
      }
      this.config = clone({ ...defaults, ...arg });
      this.interceptors = {
        request: new InterceptorManager(),
        response: new InterceptorManager()
      };
    }
    /**
    * @Function
    * @param {Request~setConfigCallback} f - 设置全局默认配置
    */
    setConfig(f) {
      this.config = f(this.config);
    }
    middleware(config2) {
      config2 = mergeConfig(this.config, config2);
      const chain = [dispatchRequest, void 0];
      let promise2 = Promise.resolve(config2);
      this.interceptors.request.forEach((interceptor) => {
        chain.unshift(interceptor.fulfilled, interceptor.rejected);
      });
      this.interceptors.response.forEach((interceptor) => {
        chain.push(interceptor.fulfilled, interceptor.rejected);
      });
      while (chain.length) {
        promise2 = promise2.then(chain.shift(), chain.shift());
      }
      return promise2;
    }
    /**
    * @Function
    * @param {Object} config - 请求配置项
    * @prop {String} options.url - 请求路径
    * @prop {Object} options.data - 请求参数
    * @prop {Object} [options.responseType = config.responseType] [text|arraybuffer] - 响应的数据类型
    * @prop {Object} [options.dataType = config.dataType] - 如果设为 json，会尝试对返回的数据做一次 JSON.parse
    * @prop {Object} [options.header = config.header] - 请求header
    * @prop {Object} [options.method = config.method] - 请求方法
    * @returns {Promise<unknown>}
    */
    request(config2 = {}) {
      return this.middleware(config2);
    }
    get(url2, options = {}) {
      return this.middleware({
        url: url2,
        method: "GET",
        ...options
      });
    }
    post(url2, data, options = {}) {
      return this.middleware({
        url: url2,
        data,
        method: "POST",
        ...options
      });
    }
    put(url2, data, options = {}) {
      return this.middleware({
        url: url2,
        data,
        method: "PUT",
        ...options
      });
    }
    delete(url2, data, options = {}) {
      return this.middleware({
        url: url2,
        data,
        method: "DELETE",
        ...options
      });
    }
    options(url2, data, options = {}) {
      return this.middleware({
        url: url2,
        data,
        method: "OPTIONS",
        ...options
      });
    }
    upload(url2, config2 = {}) {
      config2.url = url2;
      config2.method = "UPLOAD";
      return this.middleware(config2);
    }
    download(url2, config2 = {}) {
      config2.url = url2;
      config2.method = "DOWNLOAD";
      return this.middleware(config2);
    }
  };
  let platform = "none";
  platform = "vue3";
  platform = "plus";
  const platform$1 = platform;
  const http$1 = new Request$1();
  let themeType = ["primary", "success", "error", "warning", "info"];
  function setConfig(configs) {
    index$3.shallowMerge(config$1, configs.config || {});
    index$3.shallowMerge(props$C, configs.props || {});
    index$3.shallowMerge(color, configs.color || {});
    index$3.shallowMerge(zIndex, configs.zIndex || {});
  }
  index$3.setConfig = setConfig;
  const $u = {
    route,
    date: index$3.timeFormat,
    // 另名date
    colorGradient: colorGradient$1.colorGradient,
    hexToRgb: colorGradient$1.hexToRgb,
    rgbToHex: colorGradient$1.rgbToHex,
    colorToRgba: colorGradient$1.colorToRgba,
    test,
    type: themeType,
    http: http$1,
    config: config$1,
    // uview-plus配置信息相关，比如版本号
    zIndex,
    debounce,
    throttle,
    mixin,
    mpMixin,
    props: props$C,
    ...index$3,
    color,
    platform: platform$1
  };
  const install = (Vue2) => {
    uni.$u = $u;
    Vue2.config.globalProperties.$u = $u;
    Vue2.mixin(mixin);
  };
  const uviewPlus = {
    install
  };
  const index$2 = {
    getChargeOperateVideo: {
      title: "获取非羁押端操作视频",
      url: "/app/basicConfig/getChargeOperateVideo",
      method: "get"
    },
    listPendApprovalMessage: {
      title: "获取待办审批列表",
      url: "/app/pendApprovalMessage/listPendApprovalMessage",
      method: "get"
    },
    listByChargeUserId: {
      title: "获取关联非羁押人员列表",
      url: "/app/nonCustodial/account/listByChargeUserId",
      method: "get"
    },
    listNonCustodialSignPage: {
      title: "非羁押人员签到记录分页列表",
      url: "/app/signAppeal/listNonCustodialSignPage",
      method: "GET"
    },
    signAppealApproval: {
      title: "申诉审批",
      url: "/app/signAppeal/signAppealApproval",
      method: "post"
    },
    leaveListPendingPage: {
      title: "获取待审批请假申请分页列表",
      url: "/app/charge/leaveAuditRecord/listPendingPage",
      method: "get"
    },
    leaveListRecordPage: {
      title: "获取已审批请假申请分页列表",
      url: "/app/charge/leaveAuditRecord/listRecordPage",
      method: "get"
    },
    leaveAuditDetail: {
      title: "获取请假申请详情",
      url: "/app/charge/leaveAuditRecord/getDetail",
      method: "get"
    },
    leaveAuditAppraise: {
      title: "审批请假申请",
      url: "/app/charge/leaveAuditRecord/appraise",
      method: "post"
    },
    callListPendingPage: {
      title: "获取待处理的传唤记录分页列表",
      url: "/app/charge/call/listPendingPage",
      method: "get"
    },
    listCallRecordPage: {
      title: "获取传唤记录分页列表",
      url: "/app/charge/call/listCallRecordPage",
      method: "get"
    },
    createCall: {
      title: "发起传唤",
      url: "/app/charge/call/createCall",
      method: "post"
    },
    callAuditDetail: {
      title: "获取传唤记录详情",
      url: "/app/charge/call/getDetail",
      method: "get"
    },
    callAppraise: {
      title: "评价传唤",
      url: "/app/charge/call/appraise",
      method: "post"
    },
    listNonCustodialPage: {
      title: "获取取保候审人员分页列表",
      url: "/app/charge/spotCheck/listNonCustodialPage",
      method: "GET"
    },
    listSpotCheckRecordPage: {
      title: "获取抽查记录分页列表",
      url: "/app/charge/spotCheck/listSpotCheckRecordPage",
      method: "get"
    },
    spotCheckRecordDetail: {
      title: "获取抽查记录详情",
      url: "/app/charge/spotCheck/getDetail",
      method: "get"
    },
    startCheck: {
      title: "开始抽查",
      url: "/app/charge/spotCheck/startCheck",
      method: "post"
    },
    endCheck: {
      title: "结束抽查",
      url: "/app/charge/spotCheck/endCheck",
      method: "post"
    },
    listExceptionPage: {
      title: "获取异常报告分页列表",
      url: "/app/charge/scoreRecord/listExceptionPage",
      method: "get"
    },
    insertTask: {
      title: "发布任务",
      url: "/app/charge/task/insertTask",
      method: "post"
    },
    chargeTaskListPage: {
      title: "获取任务分页列表",
      url: "/app/charge/task/listPage",
      method: "get"
    },
    chargeTaskDetail: {
      title: "获取任务详情",
      url: "/app/charge/task/getDetail",
      method: "get"
    },
    appealRecordListPage: {
      title: "获取申诉记录分页列表",
      url: "/app/charge/appealRecord/listPage",
      method: "get"
    },
    appealRecordDetail: {
      title: "获取申诉记录详情",
      url: "/app/charge/appealRecord/getDetail",
      method: "get"
    },
    handleAppealRecord: {
      title: "处理申诉记录",
      url: "/app/charge/appealRecord/handle",
      method: "post"
    },
    scoreRule: {
      title: "得分规则",
      url: "/app/scoreRule/getById",
      method: "get"
    },
    scanCodeBind: {
      title: "扫码绑定非羁押人员",
      url: "/app/user/scanCodeBind",
      method: "post"
    },
    listNonCustodialAccountPage: {
      title: "管控人员分页列表",
      url: "/app/nonCustodial/account/listNonCustodialAccountPage",
      method: "get"
    },
    getNonCustodialAccountInfo: {
      title: "管控人员详细信息",
      url: "/app/nonCustodial/account/getNonCustodialAccountInfo",
      method: "get"
    },
    listUserScore: {
      title: "管控人员得分列表",
      url: "/app/charge/scoreRecord/listUserScore",
      method: "get"
    },
    getLatestPosition: {
      title: "最新一条定位信息",
      url: "/app/position/getLatestPosition",
      method: "get"
    },
    countAlarmNumber: {
      title: "统计告警次数",
      url: "/app/alarm/countAlarmNumber",
      method: "get"
    },
    alarmListPage: {
      title: "告警列表",
      url: "/app/alarm/listPage",
      method: "get"
    }
  };
  const __vite_glob_0_0 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
    __proto__: null,
    default: index$2
  }, Symbol.toStringTag, { value: "Module" }));
  const index$1 = {
    register: {
      title: "注册",
      url: "/app/user/register",
      method: "post"
    },
    login: {
      title: "登录",
      url: "/app/user/login",
      method: "post"
    },
    forgotPassword: {
      title: "忘记密码",
      url: "/app/user/forgotPassword",
      method: "post"
    },
    getUserDetail: {
      title: "获取个人信息",
      url: "/app/user/getUserDetail",
      method: "get"
    },
    updateUser: {
      title: "修改个人信息",
      url: "/app/user/updateUser",
      method: "post"
    },
    getFaceCheckLink: {
      title: "获取非羁押端操作视频",
      url: "/app/user/getFaceCheckLink",
      method: "post"
    },
    getSmsVerifyCode: {
      title: "获取短信验证码",
      url: "/sys/common/getSmsVerifyCode",
      method: "post"
    },
    sendSmsCheck: {
      title: "发送短信验证码前置校验",
      url: "/app/user/sendSmsCheck",
      method: "post"
    },
    getFaceCheckLink: {
      title: "获取人脸链接",
      url: "/app/user/getFaceCheckLink",
      method: "post"
    },
    queryFacialVerificationResults: {
      title: "查询人脸核身结果",
      url: "/app/user/queryFacialVerificationResults",
      method: "post"
    },
    checkSmsVerifyCode: {
      title: "校验验证码是否正确",
      url: "/app/user/checkSmsVerifyCode",
      method: "post"
    },
    getDistrict: {
      title: "根据地区编码获取地区列表",
      url: "/sys/common/getDistrict",
      method: "get"
    },
    getSubDistrict: {
      title: "根据省份编码获取市区列表",
      url: "/sys/common/getSubDistrict",
      method: "get"
    },
    getUserAppResource: {
      title: "获取菜单配置",
      url: "/app/appResource/getUserAppResource",
      method: "get"
    },
    exit: {
      title: "退出登录",
      url: "/app/user/exit",
      method: "post"
    },
    updateUserPhone: {
      title: "更改手机号",
      url: "/app/user/updateUserPhone",
      method: "post"
    },
    getAreaAndParentArea: {
      title: "根据地区编码获取地区及其上级地区信息",
      url: "/sys/common/getAreaAndParentArea",
      method: "get"
    }
  };
  const __vite_glob_0_1 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
    __proto__: null,
    default: index$1
  }, Symbol.toStringTag, { value: "Module" }));
  const index = {
    getNonCustodialOperateVideo: {
      title: "获取非羁押端操作视频",
      url: "/app/basicConfig/getNonCustodialOperateVideo",
      method: "get"
    },
    getUserPositionFrequency: {
      title: "获取登录用户定位频率",
      url: "/app/nonCustodial/account/getUserPositionFrequency",
      method: "get"
    },
    savePosition: {
      title: "保存定位信息",
      url: "/app/position/savePosition",
      method: "post"
    },
    savePositionAbnormalAlarm: {
      title: "保存定位异常告警信息",
      url: "/app/alarm/savePositionAbnormalAlarm",
      method: "post"
    },
    listChargeUserByAccountId: {
      title: "获取管理人员列表",
      url: "/app/nonCustodial/account/listChargeUserByAccountId",
      method: "get"
    },
    generateCodeToStream: {
      title: "生成二维码文件流",
      url: "/app/user/generateCodeToStream",
      method: "get"
    },
    listUserTodaySign: {
      title: "当天签到列表",
      url: "/app/sign/listUserTodaySign",
      method: "get"
    },
    signIn: {
      title: "签到",
      url: "/app/sign/signIn",
      method: "post"
    },
    listSignPage: {
      title: "签到记录分页列表",
      url: "/app/sign/listSignPage",
      method: "get"
    },
    getPoliceInfo: {
      title: "获取民警信息",
      url: "/app/user/getPoliceInfo",
      method: "get"
    },
    saveSignAppeal: {
      title: "发起申诉",
      url: "/app/signAppeal/saveSignAppeal",
      method: "post"
    },
    listSignAppealPage: {
      title: "签到申诉分页列表",
      url: "/app/signAppeal/listSignAppealPage",
      method: "get"
    },
    getSignAppealInfo: {
      title: "签到申诉详情",
      url: "/app/signAppeal/getSignAppealInfo",
      method: "get"
    },
    leaveListPage: {
      title: "获取请假申请分页列表",
      url: "/app/nonCustodial/leaveAuditRecord/listPage",
      method: "get"
    },
    leaveSubmit: {
      title: "提交请假申请",
      url: "/app/nonCustodial/leaveAuditRecord/submit",
      method: "post"
    },
    leaveDetail: {
      title: "获取请假申请详情",
      url: "/app/nonCustodial/leaveAuditRecord/getDetail",
      method: "get"
    },
    callListPage: {
      title: "获取传唤记录分页列表",
      url: "/app/nonCustodial/call/listPage",
      method: "get"
    },
    callDetail: {
      title: "获取传唤记录详情",
      url: "/app/nonCustodial/call/getDetail",
      method: "get"
    },
    callHandle: {
      title: "处理传唤",
      url: "/app/nonCustodial/call/handle",
      method: "post"
    },
    checkListPage: {
      title: "获取抽查记录分页列表",
      url: "/app/nonCustodial/spotCheck/listPage",
      method: "get"
    },
    checkDetail: {
      title: "获取抽查记录详情",
      url: "/app/nonCustodial/spotCheck/getDetailById",
      method: "get"
    },
    checkHandle: {
      title: "处理抽查",
      url: "/app/nonCustodial/spotCheck/handle",
      method: "post"
    },
    caseListPage: {
      title: "获取案例分页列表",
      url: "/app/case/listPage",
      method: "get"
    },
    caseDetail: {
      title: "获取案例详情",
      url: "/app/case/getDetail",
      method: "get"
    },
    caseAddReadNum: {
      title: "增加案例阅读量",
      url: "/app/case/addReadNum",
      method: "post"
    },
    answerListPage: {
      title: "获取学习答题分页列表",
      url: "/app/nonCustodial/answer/listPage",
      method: "get"
    },
    saveAnswer: {
      title: "保存答题",
      url: "/app/nonCustodial/answer/saveAnswer",
      method: "post"
    },
    answerDetail: {
      title: "获取学习答题详情（未作答）",
      url: "/app/nonCustodial/answer/getDetail",
      method: "get"
    },
    getAnswerDetail: {
      title: "获取学习答题详情（已作答）",
      url: "/app/nonCustodial/answer/getAnswerDetail",
      method: "get"
    },
    lawListPage: {
      title: "获取法律法规分页列表",
      url: "/app/law/listPage",
      method: "get"
    },
    lawDetail: {
      title: "获取法律法规详情",
      url: "/app/law/getDetail",
      method: "get"
    },
    lawAddReadNum: {
      title: "增加法律阅读量",
      url: "/app/law/addReadNum",
      method: "post"
    },
    lawAddReadNum: {
      title: "增加法律阅读量",
      url: "/app/law/addReadNum",
      method: "post"
    },
    saveAppeal: {
      title: "发起申诉",
      url: "/app/charge/appealRecord/saveAppeal",
      method: "post"
    },
    taskListPage: {
      title: "获取任务详情",
      url: "/app/nonCustodial/task/listPage",
      method: "get"
    },
    taskDetail: {
      title: "获取任务详情",
      url: "/app/nonCustodial/task/getDetail",
      method: "get"
    },
    completeTask: {
      title: "填写完成情况",
      url: "/app/nonCustodial/task/completeTask",
      method: "post"
    },
    messageListPage: {
      title: "获取消息通知列表",
      url: "/app/nonCustodial/message/listMessage",
      method: "get"
    },
    listMessageByType: {
      title: "获取消息通知分页列表",
      url: "/app/nonCustodial/message/listMessageByType",
      method: "get"
    }
  };
  const __vite_glob_0_2 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
    __proto__: null,
    default: index
  }, Symbol.toStringTag, { value: "Module" }));
  class Http {
    config() {
      const userStore = useUserStore();
      const config2 = {
        // 超时
        timeout: 1e4,
        header: {
          "Content-Type": "application/json",
          Authorization: userStore.token,
          PositionFrequency: userStore.interval
          // account: '13045951949',
          // companyId: '7542624237258260480'
        }
      };
      return config2;
    }
    async request(requestOptions) {
      useUserStore();
      const config2 = this.config();
      requestOptions = {
        ...config2,
        ...requestOptions,
        header: { ...config2.header, ...requestOptions.header }
      };
      if (!/^http/.test(requestOptions.url)) {
        requestOptions.url = `${BASE_URL}${requestOptions.url || ""}`;
      }
      return new Promise(function(resolve, reject) {
        uni.request({
          ...requestOptions,
          success(res) {
            resolve(res.data);
          },
          fail(err) {
            reject(err);
          }
        });
      });
    }
  }
  const http = new Http();
  const modules = /* @__PURE__ */ Object.assign({
    "./admin/index.js": __vite_glob_0_0,
    "./common/index.js": __vite_glob_0_1,
    "./user/index.js": __vite_glob_0_2
  });
  const apiList = {};
  for (const path in modules) {
    const apiObj = modules[path].default;
    const a = Object.keys(apiObj).length;
    const b = Object.keys(apiList).length;
    Object.assign(apiList, apiObj);
    const c = Object.keys(apiList).length;
    const urlList = Object.values(apiList).map((item) => item.url);
    const setUrlList = new Set(urlList);
    if (c !== a + b)
      throw `${path}中存在重复的api命名`;
    if (urlList.length !== setUrlList.size)
      throw `${path}中存在重复的api地址`;
  }
  const Request = {};
  for (const key in apiList) {
    Request[key] = async (data = {}) => {
      const { apiLoading, apiReject, apiFile, ...params } = data;
      let res = null;
      if (apiLoading) {
        uni.showLoading({
          title: typeof apiLoading === "string" ? apiLoading : "加载中...",
          mask: true
        });
      }
      try {
        res = await http.request({
          ...apiList[key],
          data: params
        });
      } catch (err) {
        res = err;
      } finally {
        apiLoading && uni.hideLoading();
      }
      if ((!apiReject || typeof apiReject === "number" && res.code !== apiReject) && res.retCode !== "000" && !apiFile) {
        formatAppLog("log", "at api/index.js:47", "rr", res, params);
        uni.showToast({
          icon: "none",
          title: res.retMessage || "服务异常"
        });
      }
      const defaultConfig = http.config();
      const logParams = {
        "[请求参数]": params,
        "[请求配置]": {
          ...defaultConfig,
          ...apiList[key],
          header: { ...defaultConfig.header, ...apiList[key].header }
        }
      };
      console[res.retCode === "000" ? "log" : "error"](
        `${apiList[key].title}`,
        res,
        logParams
      );
      return res;
    };
  }
  const constData = {
    primaryColor: "#00c8cf",
    // 获取dom信息
    getRect(selector, component) {
      return new Promise((resolve) => {
        uni.createSelectorQuery().in(component).select(selector).boundingClientRect((rect) => {
          if (rect)
            resolve(rect);
        }).exec();
      });
    },
    Request
  };
  for (const key in constData) {
    uni[key] = constData[key];
  }
  function checkToken() {
    let token;
    if (uni.getStorageSync("geeker-user"))
      token = JSON.parse(uni.getStorageSync("geeker-user")).token;
    if (token)
      uni.reLaunch({
        url: "/pages/home/index"
      });
    else
      uni.reLaunch({
        url: "/pages/login/role"
      });
  }
  checkToken();
  function createApp() {
    const app = vue.createVueApp(App).use(pinia).use(uviewPlus);
    app.config.globalProperties.uni = uni;
    app.config.globalProperties.Request = Request;
    return {
      app
    };
  }
  const { app: __app__, Vuex: __Vuex__, Pinia: __Pinia__ } = createApp();
  uni.Vuex = __Vuex__;
  uni.Pinia = __Pinia__;
  __app__.provide("__globalStyles", __uniConfig.styles);
  __app__._component.mpType = "app";
  __app__._component.render = () => {
  };
  __app__.mount("#app");
})(Vue);
