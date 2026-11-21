// Connect the static coding diagram after its responsive layout settles.
const codingGraph = document.querySelector('.coding-graph');
if (codingGraph) {
  const drawCodingEdges = () => {
    const bounds = codingGraph.getBoundingClientRect();
    const nodes = Object.fromEntries([...codingGraph.querySelectorAll('[data-coding-node]')].map(el => {
      const r = el.getBoundingClientRect();
      return [el.dataset.codingNode, {x:r.left-bounds.left,y:r.top-bounds.top,w:r.width,h:r.height}];
    }));
    codingGraph.querySelectorAll('[data-edge]').forEach(edge => {
      const [from,to] = edge.dataset.edge.split(':').map(id => nodes[id]);
      edge.setAttribute('d', `M${from.x+from.w+3},${from.y+from.h/2} L${to.x-5},${to.y+to.h/2}`);
    });
    const coder = nodes.code;
    const rail = Math.max(...Object.values(nodes).map(n=>n.y+n.h))+24;
    codingGraph.querySelectorAll('[data-repair]').forEach(edge => {
      const source = nodes[edge.dataset.repair];
      const join = edge.dataset.repair === 'checks';
      edge.setAttribute('d', `M${source.x+source.w/2},${source.y+source.h} V${rail}${join?'':` H${coder.x+coder.w/2} V${coder.y+coder.h+5}`}`);
    });
  };
  new ResizeObserver(drawCodingEdges).observe(codingGraph);
  document.fonts.ready.then(drawCodingEdges);
}
