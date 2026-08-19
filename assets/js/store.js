/**
 * NvM Planner — localStorage Helper
 */

var Store = {
  _KEY: 'nvmPlanner',

  get: function (key, fallback) {
    try {
      var data = JSON.parse(localStorage.getItem(this._KEY) || '{}');
      return data[key] != null ? data[key] : fallback;
    } catch (e) { return fallback; }
  },

  set: function (key, value) {
    try {
      var data = JSON.parse(localStorage.getItem(this._KEY) || '{}');
      data[key] = value;
      localStorage.setItem(this._KEY, JSON.stringify(data));
    } catch (e) {}
  },

  getTheme: function () { return this.get('theme', 'dark'); },
  setTheme: function (t) { this.set('theme', t); },
};

window.Store = Store;
