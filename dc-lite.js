/* Small renderer for the portfolio's component pages (sc-if, sc-for, {{ holes }}, onClick). No dependencies. */
(function () {
  var HOLE = /\{\{\s*([^}]*?)\s*\}\}/g;
  var WHOLE = /^\s*\{\{\s*([^}]*?)\s*\}\}\s*$/;
  function lookup(path, scope) {
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    var parts = path.split('.'), v = scope;
    for (var i = 0; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  function interp(str, scope) {
    return str.replace(HOLE, function (_, p) { var v = lookup(p, scope); return v == null ? '' : String(v); });
  }
  var SVG = 'http://www.w3.org/2000/svg';
  function build(nodes, scope, parent, ns) {
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.nodeType === 3) { parent.appendChild(document.createTextNode(interp(n.nodeValue, scope))); continue; }
      if (n.nodeType !== 1) continue;
      var tag = n.tagName.toLowerCase();
      if (tag === 'sc-if') {
        var m = WHOLE.exec(n.getAttribute('value') || '');
        if (m ? lookup(m[1], scope) : false) build(n.childNodes, scope, parent, ns);
        continue;
      }
      if (tag === 'sc-for') {
        var lm = WHOLE.exec(n.getAttribute('list') || ''), list = lm ? lookup(lm[1], scope) : [], as = n.getAttribute('as') || 'item';
        (list || []).forEach(function (item, idx) {
          var s = Object.create(scope); s[as] = item; s.$index = idx;
          build(n.childNodes, s, parent, ns);
        });
        continue;
      }
      var myNs = tag === 'svg' ? SVG : ns;
      var el = myNs ? document.createElementNS(myNs, tag) : document.createElement(tag);
      for (var a = 0; a < n.attributes.length; a++) {
        var name = n.attributes[a].name, val = n.attributes[a].value;
        if (name.indexOf('hint-') === 0) continue;
        var w = WHOLE.exec(val);
        if (w) {
          var v = lookup(w[1], scope);
          if (/^on[A-Za-z]+$/.test(name)) { if (typeof v === 'function') el.addEventListener(name.slice(2).toLowerCase(), v); continue; }
          if (v == null || (v === false && !/^(aria|data)-/.test(name))) continue;
          el.setAttribute(name, String(v));
        } else {
          el.setAttribute(name, val.indexOf('{{') >= 0 ? interp(val, scope) : val);
        }
      }
      build(n.childNodes, scope, el, tag === 'foreignobject' ? null : myNs);
      parent.appendChild(el);
    }
  }
  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.setState = function (p) {
    var next = typeof p === 'function' ? p(this.state) : p;
    this.state = Object.assign({}, this.state, next);
    this._paint();
  };
  DCLogic.prototype.forceUpdate = function () { this._paint(); };
  window.DCLogic = DCLogic;
  window.dcMount = function (Component) {
    var tpl = document.getElementById('dc-tpl'), root = document.getElementById('dc-root');
    var inst = new Component({});
    inst._paint = function () {
      var y = window.scrollY, x = window.scrollX;
      var vals = inst.renderVals() || {};
      var frag = document.createDocumentFragment();
      build(tpl.content.childNodes, vals, frag, null);
      root.replaceChildren(frag);
      window.scrollTo(x, y);
    };
    if (inst.componentWillMount) inst.componentWillMount();
    inst._paint();
    if (inst.componentDidMount) inst.componentDidMount();
  };
})();
