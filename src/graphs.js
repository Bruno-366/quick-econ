import * as am5 from "@amcharts/amcharts5";
import * as am5xy from "@amcharts/amcharts5/xy";
import am5themes_Animated from "@amcharts/amcharts5/themes/Animated";

const COLORS = {
  blue: am5.color(0x2563eb),
  red: am5.color(0xdc4c4c),
  green: am5.color(0x059669),
  gold: am5.color(0xca8a04),
  purple: am5.color(0x7c3aed),
  ink: am5.color(0x172033),
  muted: am5.color(0x64748b),
  grid: am5.color(0xdce4ef),
  white: am5.color(0xffffff),
};
const charts = new Map();
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const range = (start, end, count) =>
  Array.from({ length: count + 1 }, (_, index) => start + (end - start) * index / count);

function createChart(id, xTitle, yTitle, yMax = 100, xMax = 100) {
  const root = am5.Root.new(id);
  root.setThemes([am5themes_Animated.new(root)]);
  const chart = root.container.children.push(am5xy.XYChart.new(root, {
    panX: false,
    panY: false,
    wheelX: "none",
    wheelY: "none",
    layout: root.verticalLayout,
  }));
  const xRenderer = am5xy.AxisRendererX.new(root, { minGridDistance: 42 });
  const yRenderer = am5xy.AxisRendererY.new(root, { minGridDistance: 34 });
  xRenderer.labels.template.setAll({ fontSize: 12, fill: COLORS.muted });
  yRenderer.labels.template.setAll({ fontSize: 12, fill: COLORS.muted });
  xRenderer.grid.template.setAll({ stroke: COLORS.grid, strokeOpacity: 0.65 });
  yRenderer.grid.template.setAll({ stroke: COLORS.grid, strokeOpacity: 0.65 });
  const xAxis = chart.xAxes.push(am5xy.ValueAxis.new(root, {
    min: 0, max: xMax, strictMinMax: true, renderer: xRenderer, numberFormat: "#",
  }));
  const yAxis = chart.yAxes.push(am5xy.ValueAxis.new(root, {
    min: 0, max: yMax, strictMinMax: true, renderer: yRenderer, numberFormat: "#",
  }));
  chart.bottomAxesContainer.children.push(am5.Label.new(root, {
    text: xTitle, x: am5.p50, centerX: am5.p50, paddingTop: 7,
    fontSize: 13, fontWeight: "600", fill: COLORS.ink,
  }));
  chart.leftAxesContainer.children.push(am5.Label.new(root, {
    text: yTitle, rotation: -90, y: am5.p50, centerY: am5.p50,
    paddingBottom: 7, fontSize: 13, fontWeight: "600", fill: COLORS.ink,
  }));
  const legend = chart.children.push(am5.Legend.new(root, {
    centerX: am5.p50, x: am5.p50, layout: am5.GridLayout.new(root, { maxColumns: 3 }),
    marginTop: 2, marginBottom: 0,
  }));
  legend.labels.template.setAll({ fontSize: 12, fill: COLORS.muted });
  const value = { root, chart, xAxis, yAxis, legend, series: new Map() };
  charts.set(id, value);
  return value;
}

function addLine(chart, key, name, color, options = {}) {
  const series = chart.chart.series.push(am5xy.LineSeries.new(chart.root, {
    name,
    xAxis: chart.xAxis,
    yAxis: chart.yAxis,
    valueXField: "x",
    valueYField: "y",
    stroke: color,
    fill: color,
    connect: true,
    tooltip: am5.Tooltip.new(chart.root, {
      labelText: `${name}\n{valueX}: {valueY}`,
    }),
  }));
  series.strokes.template.setAll({
    strokeWidth: options.strokeWidth ?? 3,
    strokeDasharray: options.dash,
    strokeOpacity: options.strokeOpacity ?? 1,
  });
  if (options.bullets) {
    series.strokes.template.setAll({ strokeOpacity: 0 });
    series.bullets.push((root, _series, dataItem) => {
      const point = am5.Container.new(root, {});
      point.children.push(am5.Circle.new(root, {
        radius: options.radius ?? 6,
        fill: color,
        stroke: COLORS.white,
        strokeWidth: 2,
      }));
      if (dataItem.dataContext.label) {
        point.children.push(am5.Label.new(root, {
          text: dataItem.dataContext.label,
          x: 9,
          centerY: am5.p50,
          fontSize: 12,
          fontWeight: "600",
          fill: COLORS.ink,
          background: am5.RoundedRectangle.new(root, {
            fill: COLORS.white,
            fillOpacity: 0.88,
            cornerRadiusTL: 4,
            cornerRadiusTR: 4,
            cornerRadiusBL: 4,
            cornerRadiusBR: 4,
          }),
          paddingLeft: 4,
          paddingRight: 4,
          paddingTop: 2,
          paddingBottom: 2,
        }));
      }
      return am5.Bullet.new(root, { sprite: point });
    });
  }
  chart.series.set(key, series);
  chart.legend.data.setAll(chart.chart.series.values);
  return series;
}

function addArea(chart, key, name, color) {
  const series = chart.chart.series.push(am5xy.LineSeries.new(chart.root, {
    name,
    xAxis: chart.xAxis,
    yAxis: chart.yAxis,
    valueXField: "x",
    valueYField: "upper",
    openValueYField: "lower",
    stroke: color,
    fill: color,
    tooltip: am5.Tooltip.new(chart.root, { labelText: name }),
  }));
  series.strokes.template.setAll({ strokeOpacity: 0 });
  series.fills.template.setAll({ visible: true, fillOpacity: 0.22 });
  chart.series.set(key, series);
  chart.legend.data.setAll(chart.chart.series.values);
  return series;
}

function setData(chart, key, data) {
  chart.series.get(key).data.setAll(data);
}

function lineData(fn, xStart = 0, xEnd = 100, count = 60) {
  return range(xStart, xEnd, count).map(x => ({ x, y: clamp(fn(x), 0, 350) }));
}

function bind(id, outputId, format, update) {
  const input = document.getElementById(id);
  const output = document.getElementById(outputId);
  const render = () => {
    output.value = format(Number(input.value));
    output.textContent = output.value;
    update(Number(input.value));
  };
  input.addEventListener("input", render);
  render();
}

function initPpf() {
  const chart = createChart("ppf-chart", "Good A", "Good B", 100);
  addLine(chart, "frontier", "Production possibilities frontier", COLORS.blue, { strokeWidth: 4 });
  addLine(chart, "efficient", "Efficient", COLORS.green, { bullets: true, radius: 7 });
  addLine(chart, "inefficient", "Inefficient", COLORS.gold, { bullets: true, radius: 7 });
  addLine(chart, "unattainable", "Unattainable", COLORS.red, { bullets: true, radius: 7 });
  function update() {
    const maxA = Number(document.getElementById("ppf-x").value);
    const maxB = Number(document.getElementById("ppf-y").value);
    const curvature = Number(document.getElementById("ppf-curvature").value);
    setData(chart, "frontier", range(0, maxA, 60).map(x => ({
      x, y: maxB * Math.pow(1 - Math.pow(x / maxA, curvature), 1 / curvature),
    })));
    const x = maxA * 0.55;
    const y = maxB * Math.pow(1 - Math.pow(x / maxA, curvature), 1 / curvature);
    setData(chart, "efficient", [{ x, y, label: "Efficient" }]);
    setData(chart, "inefficient", [{ x: maxA * 0.35, y: maxB * 0.25, label: "Inefficient" }]);
    setData(chart, "unattainable", [{ x: maxA * 0.68, y: maxB * 0.94, label: "Outside" }]);
    const u = x / maxA;
    const opportunityCostA = (y / x) * (Math.pow(u, curvature) / (1 - Math.pow(u, curvature)));
    document.getElementById("ppf-readout").textContent =
      `At this efficient point, producing about ${x.toFixed(0)} units of Good A requires about ${y.toFixed(0)} units of Good B. A small increase in Good A sacrifices approximately ${opportunityCostA.toFixed(2)} units of Good B.`;
  }
  bind("ppf-x", "ppf-x-out", value => value, update);
  bind("ppf-y", "ppf-y-out", value => value, update);
  bind("ppf-curvature", "ppf-curvature-out", value => value.toFixed(1), update);
}

function initSurplus() {
  const chart = createChart("surplus-chart", "Market quantity", "Price", 130);
  addArea(chart, "consumer", "Consumer surplus", COLORS.blue);
  addArea(chart, "producer", "Producer surplus", COLORS.green);
  addLine(chart, "demand", "Demand", COLORS.blue);
  addLine(chart, "supply", "Supply", COLORS.red);
  addLine(chart, "equilibrium", "Equilibrium price", COLORS.ink, { dash: [5, 4], strokeWidth: 2 });
  addLine(chart, "quantity", "Equilibrium quantity", COLORS.ink, { dash: [5, 4], strokeWidth: 2 });
  addLine(chart, "eq-point", "Market equilibrium", COLORS.purple, { bullets: true, radius: 7 });
  function update() {
    const a = Number(document.getElementById("cs-demand").value);
    const b = Number(document.getElementById("cs-demand-slope").value);
    const c = Number(document.getElementById("cs-supply").value);
    const supplySlope = Number(document.getElementById("cs-supply-slope").value);
    const quantity = clamp((a - c) / (b + supplySlope), 0, 100);
    const price = a - b * quantity;
    const demand = lineData(x => a - b * x);
    const supply = lineData(x => c + supplySlope * x);
    setData(chart, "demand", demand);
    setData(chart, "supply", supply);
    setData(chart, "consumer", range(0, quantity, 30).map(x => ({ x, upper: a - b * x, lower: price })));
    setData(chart, "producer", range(0, quantity, 30).map(x => ({ x, upper: price, lower: c + supplySlope * x })));
    setData(chart, "equilibrium", [{ x: 0, y: price }, { x: 100, y: price }]);
    setData(chart, "quantity", [{ x: quantity, y: 0 }, { x: quantity, y: 130 }]);
    setData(chart, "eq-point", [{ x: quantity, y: price, label: "Equilibrium" }]);
    const cs = 0.5 * quantity * (a - price);
    const ps = 0.5 * quantity * (price - c);
    document.getElementById("cs-readout").textContent =
      `Equilibrium: Q = ${quantity.toFixed(1)}, P = ${price.toFixed(1)}. Consumer surplus ≈ ${cs.toFixed(0)}; producer surplus ≈ ${ps.toFixed(0)}.`;
  }
  bind("cs-demand", "cs-demand-out", value => value, update);
  bind("cs-demand-slope", "cs-demand-slope-out", value => value.toFixed(1), update);
  bind("cs-supply", "cs-supply-out", value => value, update);
  bind("cs-supply-slope", "cs-supply-slope-out", value => value.toFixed(1), update);
}

function initMarketGap() {
  const chart = createChart("market-chart", "Quantity", "Price", 100);
  addLine(chart, "demand", "Demand", COLORS.blue);
  addLine(chart, "supply", "Supply", COLORS.red);
  addLine(chart, "market-price", "Market price", COLORS.gold, { dash: [6, 4], strokeWidth: 3 });
  addLine(chart, "gap", "Quantity gap", COLORS.purple, { strokeWidth: 6 });
  addLine(chart, "buyers", "Quantity demanded", COLORS.blue, { bullets: true, radius: 7 });
  addLine(chart, "sellers", "Quantity supplied", COLORS.red, { bullets: true, radius: 7 });
  addLine(chart, "equilibrium", "Market equilibrium", COLORS.ink, { bullets: true, radius: 7 });
  function update() {
    const price = Number(document.getElementById("market-price").value);
    const supplySlope = Number(document.getElementById("market-supply").value);
    const quantityDemanded = clamp(100 - price, 0, 100);
    const quantitySupplied = clamp(price / supplySlope, 0, 100);
    const equilibriumQ = 100 / (1 + supplySlope);
    const equilibriumP = 100 - equilibriumQ;
    setData(chart, "demand", lineData(x => 100 - x));
    setData(chart, "supply", lineData(x => supplySlope * x));
    setData(chart, "market-price", [{ x: 0, y: price }, { x: 100, y: price }]);
    setData(chart, "gap", [
      { x: Math.min(quantityDemanded, quantitySupplied), y: price },
      { x: Math.max(quantityDemanded, quantitySupplied), y: price },
    ]);
    setData(chart, "buyers", [{ x: quantityDemanded, y: price, label: "Q demanded" }]);
    setData(chart, "sellers", [{ x: quantitySupplied, y: price, label: "Q supplied" }]);
    setData(chart, "equilibrium", [{ x: equilibriumQ, y: equilibriumP, label: "Equilibrium" }]);
    const gap = Math.abs(quantitySupplied - quantityDemanded);
    const state = quantitySupplied > quantityDemanded ? "Surplus" : quantityDemanded > quantitySupplied ? "Shortage" : "Equilibrium";
    document.getElementById("market-readout").textContent =
      `${state}: at price ${price}, quantity supplied is ${quantitySupplied.toFixed(1)} and quantity demanded is ${quantityDemanded.toFixed(1)}. The quantity gap is ${gap.toFixed(1)} units.`;
  }
  bind("market-price", "market-price-out", value => value, update);
  bind("market-supply", "market-supply-out", value => value.toFixed(1), update);
}

function makeDemand(elasticity, quantity, scale = 100) {
  return scale * Math.pow(quantity / 50, -1 / elasticity);
}

function initElasticityChart({ chartId, elasticityId, elasticityOutputId, quantityId, quantityOutputId, readoutId, elasticity, scaleId, scaleOutputId }) {
  const chart = createChart(chartId, "Quantity demanded", "Price", 300);
  addLine(chart, "demand", "Demand", COLORS.blue, { strokeWidth: 4 });
  addLine(chart, "selected", "Selected price–quantity point", COLORS.purple, { bullets: true, radius: 7 });
  addLine(chart, "price-guide", "Price at selected quantity", COLORS.muted, { dash: [5, 4], strokeWidth: 2 });
  addLine(chart, "quantity-guide", "Selected quantity", COLORS.muted, { dash: [5, 4], strokeWidth: 2 });
  function update() {
    const e = elasticityId ? Number(document.getElementById(elasticityId).value) : 1;
    const q = Number(document.getElementById(quantityId).value);
    const scale = scaleId ? Number(document.getElementById(scaleId).value) : 100;
    const demand = range(40, 100, 60).map(x => ({ x, y: makeDemand(e, x, scale) }));
    const price = makeDemand(e, q, scale);
    setData(chart, "demand", demand);
    setData(chart, "selected", [{ x: q, y: price, label: `E = ${e.toFixed(1)}` }]);
    setData(chart, "price-guide", [{ x: 0, y: price }, { x: q, y: price }]);
    setData(chart, "quantity-guide", [{ x: q, y: 0 }, { x: q, y: price }]);
    const revenue = q * price;
    document.getElementById(readoutId).textContent = elasticity === 1
      ? `At Q = ${q}, P ≈ ${price.toFixed(1)} and total revenue ≈ ${revenue.toFixed(0)}. Since elasticity is exactly 1, other points on this curve have the same total revenue.`
      : `At Q = ${q}, P ≈ ${price.toFixed(1)} and total revenue ≈ ${revenue.toFixed(0)}. |E| = ${e.toFixed(1)} means quantity responds ${e > 1 ? "more than proportionally" : "less than proportionally"} to price.`;
  }
  if (elasticityId) bind(elasticityId, elasticityOutputId, value => value.toFixed(1), update);
  if (scaleId) bind(scaleId, scaleOutputId, value => value, update);
  bind(quantityId, quantityOutputId, value => value, update);
}

function initDiseconomies() {
  const chart = createChart("diseconomies-chart", "Firm output", "Long-run average cost", 100);
  addLine(chart, "cost", "Long-run average cost", COLORS.green, { strokeWidth: 4 });
  addLine(chart, "threshold", "Minimum-cost scale", COLORS.gold, { dash: [5, 4], strokeWidth: 2 });
  addLine(chart, "minimum", "Lowest average cost", COLORS.gold, { bullets: true, radius: 7 });
  function update() {
    const mes = Number(document.getElementById("diseconomies-mes").value);
    const strength = Number(document.getElementById("diseconomies-strength").value);
    const cost = x => 28 + 0.005 * Math.pow(Math.max(0, mes - x), 2) + strength * 0.004 * Math.pow(Math.max(0, x - mes), 2);
    setData(chart, "cost", lineData(cost));
    setData(chart, "threshold", [{ x: mes, y: 0 }, { x: mes, y: 100 }]);
    setData(chart, "minimum", [{ x: mes, y: cost(mes), label: "Lowest-cost scale" }]);
    document.getElementById("diseconomies-readout").textContent =
      `After output ${mes}, average cost rises. Higher diseconomies intensity makes costs climb faster as the firm expands beyond this scale.`;
  }
  bind("diseconomies-mes", "diseconomies-mes-out", value => value, update);
  bind("diseconomies-strength", "diseconomies-strength-out", value => value.toFixed(1), update);
}

function initMes() {
  const chart = createChart("mes-chart", "Firm output", "Long-run average total cost", 100);
  addLine(chart, "cost", "Long-run average total cost", COLORS.green, { strokeWidth: 4 });
  addLine(chart, "mes-guides", "MES guide", COLORS.gold, { dash: [5, 4], strokeWidth: 2 });
  addLine(chart, "minimum", "Minimum efficient scale", COLORS.purple, { bullets: true, radius: 7 });
  function update() {
    const quantity = Number(document.getElementById("mes-quantity").value);
    const floor = Number(document.getElementById("mes-floor").value);
    const cost = x => floor + 0.008 * Math.pow(x - quantity, 2);
    setData(chart, "cost", lineData(cost));
    setData(chart, "mes-guides", [{ x: quantity, y: 0 }, { x: quantity, y: 100 }]);
    setData(chart, "minimum", [{ x: quantity, y: floor, label: "MES" }]);
    document.getElementById("mes-readout").textContent =
      `Minimum efficient scale is ${quantity} units, where long-run average total cost reaches ${floor}. Beyond this point, this stylized curve begins to rise because it models diseconomies of scale.`;
  }
  bind("mes-quantity", "mes-quantity-out", value => value, update);
  bind("mes-floor", "mes-floor-out", value => value, update);
}

function initMrpl() {
  const chart = createChart("mrpl-chart", "Labor hired", "Wage / MRPL", 100);
  addLine(chart, "mrpl", "Marginal revenue product of labor", COLORS.blue, { strokeWidth: 4 });
  addLine(chart, "wage", "Wage (marginal factor cost)", COLORS.red, { dash: [6, 4], strokeWidth: 3 });
  addLine(chart, "hire", "Profit-maximizing labor", COLORS.green, { bullets: true, radius: 7 });
  function update() {
    const productivity = Number(document.getElementById("mrpl-productivity").value);
    const price = Number(document.getElementById("mrpl-price").value);
    const wage = Number(document.getElementById("mrpl-wage").value);
    const mpl = labor => productivity * Math.sqrt(Math.max(0, 1 - labor / 100));
    const mrpl = labor => clamp(price * mpl(labor), 0, 100);
    const maxMRPL = mrpl(0);
    const hiring = maxMRPL > 0
      ? clamp(100 * (1 - Math.pow(wage / maxMRPL, 2)), 0, 100)
      : 0;
    setData(chart, "mrpl", lineData(mrpl));
    setData(chart, "wage", [{ x: 0, y: wage }, { x: 100, y: wage }]);
    setData(chart, "hire", wage <= mrpl(0)
      ? [{ x: hiring, y: wage, label: `Hire ≈ ${hiring.toFixed(0)}` }]
      : []);
    document.getElementById("mrpl-readout").textContent = wage > mrpl(0)
      ? `No labor is demanded at wage ${wage}: MRPL is below the wage for every worker.`
      : `Hire approximately ${hiring.toFixed(0)} workers, where MRPL ≈ wage (${wage}). Hiring another worker would cost more than the revenue they add.`;
  }
  bind("mrpl-productivity", "mrpl-productivity-out", value => value, update);
  bind("mrpl-price", "mrpl-price-out", value => value.toFixed(1), update);
  bind("mrpl-wage", "mrpl-wage-out", value => value, update);
}

initPpf();
initSurplus();
initMarketGap();
initElasticityChart({
  chartId: "elastic-chart",
  elasticityId: "elasticity-elastic",
  elasticityOutputId: "elasticity-elastic-out",
  quantityId: "elastic-q",
  quantityOutputId: "elastic-q-out",
  readoutId: "elastic-readout",
  elasticity: 2,
});
initElasticityChart({
  chartId: "unit-elastic-chart",
  scaleId: "unit-scale",
  scaleOutputId: "unit-scale-out",
  quantityId: "unit-q",
  quantityOutputId: "unit-q-out",
  readoutId: "unit-readout",
  elasticity: 1,
});
initElasticityChart({
  chartId: "inelastic-chart",
  elasticityId: "elasticity-inelastic",
  elasticityOutputId: "elasticity-inelastic-out",
  quantityId: "inelastic-q",
  quantityOutputId: "inelastic-q-out",
  readoutId: "inelastic-readout",
  elasticity: 0.6,
});
initDiseconomies();
initMes();
initMrpl();
