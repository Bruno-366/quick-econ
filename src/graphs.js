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
        const labelSettings = {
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
        };
        if (dataItem.dataContext.labelPlacement === "above-left") {
          Object.assign(labelSettings, {
            x: -8,
            y: -8,
            centerX: am5.p100,
            centerY: am5.p100,
          });
        } else if (dataItem.dataContext.labelPlacement === "above-right") {
          Object.assign(labelSettings, {
            x: 8,
            y: -8,
            centerX: 0,
            centerY: am5.p100,
          });
        } else if (dataItem.dataContext.labelPlacement === "below-right") {
          Object.assign(labelSettings, {
            x: 8,
            y: 8,
            centerX: 0,
            centerY: 0,
          });
        }
        point.children.push(am5.Label.new(root, {
          ...labelSettings,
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

function initBudget() {
  const chart = createChart("budget-chart", "Good X (units)", "Good Y (units)", 150, 150);
  addArea(chart, "affordable", "Affordable combinations", COLORS.blue);
  addLine(chart, "budget-line", "Budget line", COLORS.ink, { strokeWidth: 4 });
  addLine(chart, "intercepts", "All-budget intercepts", COLORS.gold, { bullets: true, radius: 7 });
  addLine(chart, "affordable-bundle", "Affordable bundle", COLORS.green, { bullets: true, radius: 7 });
  addLine(chart, "over-budget-bundle", "Over-budget bundle", COLORS.red, { bullets: true, radius: 7 });
  function update() {
    const budget = Number(document.getElementById("budget-amount").value);
    const priceX = Number(document.getElementById("budget-price-x").value);
    const priceY = Number(document.getElementById("budget-price-y").value);
    const quantityX = Number(document.getElementById("budget-quantity-x").value);
    const quantityY = Number(document.getElementById("budget-quantity-y").value);
    const xIntercept = budget / priceX;
    const yIntercept = budget / priceY;
    const spending = priceX * quantityX + priceY * quantityY;
    const bundle = {
      x: quantityX,
      y: quantityY,
      label: `(${quantityX}, ${quantityY})`,
    };
    setData(chart, "affordable", range(0, xIntercept, 50).map(x => ({
      x, upper: yIntercept * (1 - x / xIntercept), lower: 0,
    })));
    setData(chart, "budget-line", [{ x: 0, y: yIntercept }, { x: xIntercept, y: 0 }]);
    setData(chart, "intercepts", [
      {
        x: xIntercept,
        y: 0,
        label: `Max X: ${xIntercept.toFixed(1)}`,
        labelPlacement: xIntercept < 130 ? "above-right" : "above-left",
      },
      { x: 0, y: yIntercept, label: `Max Y: ${yIntercept.toFixed(1)}`, labelPlacement: "below-right" },
    ]);
    setData(chart, spending <= budget ? "affordable-bundle" : "over-budget-bundle", [bundle]);
    setData(chart, spending <= budget ? "over-budget-bundle" : "affordable-bundle", []);
    const result = spending <= budget
      ? `Affordable: this bundle costs $${spending.toFixed(2)}, leaving $${(budget - spending).toFixed(2)}.`
      : `Over budget: this bundle costs $${spending.toFixed(2)}, which is $${(spending - budget).toFixed(2)} more than the budget.`;
    document.getElementById("budget-readout").textContent =
      `The budget line reaches ${xIntercept.toFixed(1)} units of Good X or ${yIntercept.toFixed(1)} units of Good Y if all $${budget} is spent on one good. ${result}`;
  }
  bind("budget-amount", "budget-amount-out", value => `$${value}`, update);
  bind("budget-price-x", "budget-price-x-out", value => `$${value}/unit`, update);
  bind("budget-price-y", "budget-price-y-out", value => `$${value}/unit`, update);
  bind("budget-quantity-x", "budget-quantity-x-out", value => `${value} units`, update);
  bind("budget-quantity-y", "budget-quantity-y-out", value => `${value} units`, update);
}

function initPpf() {
  const chart = createChart("ppf-chart", "Good A output (units)", "Good B output (units)", 100);
  addLine(chart, "frontier", "Production possibilities frontier", COLORS.blue, { strokeWidth: 4 });
  addLine(chart, "efficient", "Efficient", COLORS.green, { bullets: true, radius: 7 });
  addLine(chart, "inefficient", "Inefficient", COLORS.gold, { bullets: true, radius: 7 });
  addLine(chart, "unattainable", "Unattainable", COLORS.red, { bullets: true, radius: 7 });
  function update() {
    const maxA = Number(document.getElementById("ppf-x").value);
    const maxB = Number(document.getElementById("ppf-y").value);
    const specialization = Number(document.getElementById("ppf-curvature").value);
    const curvature = 1 + specialization / 50;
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
  bind("ppf-x", "ppf-x-out", value => `${value} units`, update);
  bind("ppf-y", "ppf-y-out", value => `${value} units`, update);
  bind("ppf-curvature", "ppf-curvature-out", value => `${value}%`, update);
}

function initSurplus() {
  const chart = createChart("surplus-chart", "Market quantity (units)", "Price (USD per unit)", 130, 130);
  addArea(chart, "consumer", "Consumer surplus (USD)", COLORS.blue);
  addArea(chart, "producer", "Producer surplus (USD)", COLORS.green);
  addLine(chart, "demand", "Demand", COLORS.blue);
  addLine(chart, "supply", "Supply", COLORS.red);
  addLine(chart, "equilibrium", "Equilibrium price", COLORS.ink, { dash: [5, 4], strokeWidth: 2 });
  addLine(chart, "quantity", "Equilibrium quantity", COLORS.ink, { dash: [5, 4], strokeWidth: 2 });
  addLine(chart, "eq-point", "Market equilibrium", COLORS.purple, { bullets: true, radius: 7 });
  function update() {
    const a = Number(document.getElementById("cs-demand").value);
    const b = Number(document.getElementById("cs-demand-slope").value) / 10;
    const c = Number(document.getElementById("cs-supply").value);
    const supplySlope = Number(document.getElementById("cs-supply-slope").value) / 10;
    const quantity = clamp((a - c) / (b + supplySlope), 0, 130);
    const price = a - b * quantity;
    const demand = lineData(x => a - b * x, 0, 130);
    const supply = lineData(x => c + supplySlope * x, 0, 130);
    setData(chart, "demand", demand);
    setData(chart, "supply", supply);
    setData(chart, "consumer", range(0, quantity, 30).map(x => ({ x, upper: a - b * x, lower: price })));
    setData(chart, "producer", range(0, quantity, 30).map(x => ({ x, upper: price, lower: c + supplySlope * x })));
    setData(chart, "equilibrium", [{ x: 0, y: price }, { x: 130, y: price }]);
    setData(chart, "quantity", [{ x: quantity, y: 0 }, { x: quantity, y: 130 }]);
    setData(chart, "eq-point", [{ x: quantity, y: price, label: "Equilibrium" }]);
    const cs = 0.5 * quantity * (a - price);
    const ps = 0.5 * quantity * (price - c);
    document.getElementById("cs-readout").textContent =
      `Equilibrium: Q = ${quantity.toFixed(1)} units and P = $${price.toFixed(2)} per unit. Consumer surplus ≈ $${cs.toFixed(2)}; producer surplus ≈ $${ps.toFixed(2)}.`;
  }
  bind("cs-demand", "cs-demand-out", value => `$${value}/unit`, update);
  bind("cs-demand-slope", "cs-demand-slope-out", value => `$${value} per 10 units`, update);
  bind("cs-supply", "cs-supply-out", value => `$${value}/unit`, update);
  bind("cs-supply-slope", "cs-supply-slope-out", value => `$${value} per 10 units`, update);
}

function initMarketGap() {
  const chart = createChart("market-chart", "Market quantity (units)", "Price (USD per unit)", 100, 130);
  addLine(chart, "demand", "Demand", COLORS.blue);
  addLine(chart, "supply", "Supply", COLORS.red);
  addLine(chart, "market-price", "Market price", COLORS.gold, { dash: [6, 4], strokeWidth: 3 });
  addLine(chart, "gap", "Quantity gap", COLORS.purple, { strokeWidth: 6 });
  addLine(chart, "buyers", "Quantity demanded", COLORS.blue, { bullets: true, radius: 7 });
  addLine(chart, "sellers", "Quantity supplied", COLORS.red, { bullets: true, radius: 7 });
  addLine(chart, "equilibrium", "Market equilibrium", COLORS.ink, { bullets: true, radius: 7 });
  function update() {
    const price = Number(document.getElementById("market-price").value);
    const supplySlope = Number(document.getElementById("market-supply").value) / 10;
    const quantityDemanded = clamp(100 - price, 0, 100);
    const quantitySupplied = clamp(price / supplySlope, 0, 130);
    const equilibriumQ = 100 / (1 + supplySlope);
    const equilibriumP = 100 - equilibriumQ;
    setData(chart, "demand", lineData(x => 100 - x, 0, 100));
    setData(chart, "supply", lineData(x => supplySlope * x, 0, 130));
    setData(chart, "market-price", [{ x: 0, y: price }, { x: 130, y: price }]);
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
      `${state}: at a price of $${price} per unit, quantity supplied is ${quantitySupplied.toFixed(1)} units and quantity demanded is ${quantityDemanded.toFixed(1)} units. The quantity gap is ${gap.toFixed(1)} units.`;
  }
  bind("market-price", "market-price-out", value => `$${value}/unit`, update);
  bind("market-supply", "market-supply-out", value => `$${value} per 10 units`, update);
}

function makeDemand(elasticity, quantity, scale = 100) {
  return scale * Math.pow(quantity / 50, -1 / elasticity);
}

function initElasticityChart({ chartId, elasticityId, elasticityOutputId, quantityId, quantityOutputId, readoutId, elasticity, scaleId, scaleOutputId }) {
  const chart = createChart(chartId, "Quantity demanded (units)", "Price (USD per unit)", 300);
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
      ? `At Q = ${q} units, P ≈ $${price.toFixed(2)} per unit and total revenue ≈ $${revenue.toFixed(2)}. Since elasticity is exactly 1, other points on this curve have the same total revenue.`
      : `At Q = ${q} units, P ≈ $${price.toFixed(2)} per unit and total revenue ≈ $${revenue.toFixed(2)}. |E| = ${e.toFixed(1)} means quantity responds ${e > 1 ? "more than proportionally" : "less than proportionally"} to price.`;
  }
  if (elasticityId) bind(elasticityId, elasticityOutputId, value => value.toFixed(1), update);
  if (scaleId) bind(scaleId, scaleOutputId, value => `$${value}/unit at 50 units`, update);
  bind(quantityId, quantityOutputId, value => `${value} units`, update);
}

function initDiseconomies() {
  const chart = createChart("diseconomies-chart", "Firm output (units)", "Long-run average cost (USD per unit)", 100);
  addLine(chart, "cost", "Long-run average cost", COLORS.green, { strokeWidth: 4 });
  addLine(chart, "threshold", "Minimum-cost scale", COLORS.gold, { dash: [5, 4], strokeWidth: 2 });
  addLine(chart, "minimum", "Lowest average cost", COLORS.gold, { bullets: true, radius: 7 });
  function update() {
    const mes = Number(document.getElementById("diseconomies-mes").value);
    const costRise = Number(document.getElementById("diseconomies-strength").value);
    const cost = x => 28 + 0.005 * Math.pow(Math.max(0, mes - x), 2) + costRise * 0.01 * Math.pow(Math.max(0, x - mes), 2);
    setData(chart, "cost", lineData(cost));
    setData(chart, "threshold", [{ x: mes, y: 0 }, { x: mes, y: 100 }]);
    setData(chart, "minimum", [{ x: mes, y: cost(mes), label: "Lowest-cost scale" }]);
    document.getElementById("diseconomies-readout").textContent =
      `The lowest average cost occurs at ${mes} units of output. At 10 units above this scale, average cost is $${costRise.toFixed(2)} per unit higher; the curve rises faster farther beyond this point.`;
  }
  bind("diseconomies-mes", "diseconomies-mes-out", value => `${value} units`, update);
  bind("diseconomies-strength", "diseconomies-strength-out", value => `$${value.toFixed(1)}/unit`, update);
}

function initMes() {
  const chart = createChart("mes-chart", "Firm output (units)", "Long-run average total cost (USD per unit)", 100);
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
      `Minimum efficient scale is ${quantity} units, where long-run average total cost reaches $${floor} per unit. Beyond this point, this stylized curve begins to rise because it models diseconomies of scale.`;
  }
  bind("mes-quantity", "mes-quantity-out", value => `${value} units`, update);
  bind("mes-floor", "mes-floor-out", value => `$${value}/unit`, update);
}

function initMrpl() {
  const chart = createChart("mrpl-chart", "Workers hired (workers)", "MRPL / wage (USD per hour)", 100);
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
      ? `No workers are hired at a wage of $${wage} per hour: MRPL is below the wage for every worker.`
      : `Hire approximately ${hiring.toFixed(0)} workers, where MRPL ≈ the wage of $${wage} per hour. Hiring another worker would cost more than the revenue they add.`;
  }
  bind("mrpl-productivity", "mrpl-productivity-out", value => `${value} units/hour`, update);
  bind("mrpl-price", "mrpl-price-out", value => `$${value.toFixed(1)}/unit`, update);
  bind("mrpl-wage", "mrpl-wage-out", value => `$${value}/hour`, update);
}

function initLorenz() {
  const chart = createChart(
    "lorenz-chart",
    "Cumulative population share (%)",
    "Cumulative income share (%)",
  );
  addArea(chart, "inequality-area", "Inequality gap", COLORS.gold);
  addLine(chart, "equality", "Line of perfect equality", COLORS.muted, { dash: [6, 4], strokeWidth: 2 });
  addLine(chart, "lorenz", "Lorenz curve", COLORS.purple, { strokeWidth: 4 });
  function update(parameter) {
    const points = range(0, 100, 100).map(x => ({
      x,
      y: 100 * Math.pow(x / 100, parameter),
    }));
    const areaUnderCurve = points.slice(1).reduce((area, point, index) => {
      const previous = points[index];
      return area + (point.x - previous.x) * (point.y + previous.y) / 2;
    }, 0) / 10000;
    const gini = clamp(1 - 2 * areaUnderCurve, 0, 1);
    setData(chart, "inequality-area", points.map(point => ({
      x: point.x,
      upper: point.x,
      lower: point.y,
    })));
    setData(chart, "equality", [{ x: 0, y: 0 }, { x: 100, y: 100 }]);
    setData(chart, "lorenz", points);
    document.getElementById("lorenz-readout").textContent =
      `Gini coefficient: ${gini.toFixed(3)} (${(gini * 100).toFixed(1)} on a 0–100 scale).`;
  }
  bind(
    "lorenz-inequality",
    "lorenz-inequality-out",
    value => value.toFixed(1),
    update,
  );
}

initBudget();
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
initLorenz();
