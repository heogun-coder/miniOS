import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { api } from '../lib/api.js';

const Graph = () => {
  const svgRef = useRef();
  const [graph, setGraph] = useState(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [relationFilter, setRelationFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadGraph();
  }, []);

  useEffect(() => {
    if (graph) {
      renderGraph();
    }
  }, [graph, relationFilter, searchTerm]);

  const loadGraph = async () => {
    try {
      setLoading(true);
      const graphData = await api.getGraph();
      setGraph(graphData);
    } catch (error) {
      console.error('Failed to load graph:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderGraph = () => {
    if (!graph) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 800;
    const height = 600;
    
    svg.attr('width', width).attr('height', height);

    // 필터링된 엣지
    let filteredEdges = graph.edges;
    if (relationFilter !== 'all') {
      filteredEdges = graph.edges.filter(edge => edge.rel === relationFilter);
    }

    // 검색 필터링된 노드
    let filteredNodes = graph.objects;
    if (searchTerm) {
      filteredNodes = graph.objects.filter(node => 
        node.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        node.id.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // 연결된 노드만 포함
    const connectedNodeIds = new Set();
    filteredEdges.forEach(edge => {
      connectedNodeIds.add(edge.parent);
      connectedNodeIds.add(edge.child);
    });

    const nodes = filteredNodes.filter(node => 
      connectedNodeIds.has(node.id) || node.id === 'root'
    );

    // D3 force simulation
    const simulation = d3.forceSimulation(nodes)
      .force('link', d3.forceLink(filteredEdges).id(d => d.id).distance(100))
      .force('charge', d3.forceManyBody().strength(-300))
      .force('center', d3.forceCenter(width / 2, height / 2));

    // 엣지 그리기
    const link = svg.append('g')
      .selectAll('line')
      .data(filteredEdges)
      .enter().append('line')
      .attr('stroke', d => {
        switch (d.rel) {
          case 'parent-of': return '#666';
          case 'tag': return '#ff6b6b';
          case 'ref': return '#4ecdc4';
          case 'part-of': return '#45b7d1';
          default: return '#999';
        }
      })
      .attr('stroke-width', 2)
      .attr('stroke-dasharray', d => d.rel === 'parent-of' ? '0' : '5,5');

    // 엣지 레이블
    const linkLabel = svg.append('g')
      .selectAll('text')
      .data(filteredEdges)
      .enter().append('text')
      .attr('font-size', 10)
      .attr('fill', '#666')
      .text(d => d.rel);

    // 노드 그리기
    const node = svg.append('g')
      .selectAll('circle')
      .data(nodes)
      .enter().append('circle')
      .attr('r', d => {
        switch (d.type) {
          case 'dir': return 15;
          case 'file': return 10;
          case 'view': return 12;
          default: return 8;
        }
      })
      .attr('fill', d => {
        switch (d.type) {
          case 'dir': return '#ffd93d';
          case 'file': return '#6bcf7f';
          case 'view': return '#ff6b6b';
          default: return '#ddd';
        }
      })
      .attr('stroke', '#fff')
      .attr('stroke-width', 2)
      .call(d3.drag()
        .on('start', dragstarted)
        .on('drag', dragged)
        .on('end', dragended))
      .on('click', (event, d) => {
        setSelectedNode(d);
      });

    // 노드 레이블
    const nodeLabel = svg.append('g')
      .selectAll('text')
      .data(nodes)
      .enter().append('text')
      .attr('dx', 20)
      .attr('dy', 5)
      .attr('font-size', 12)
      .attr('fill', '#333')
      .text(d => d.name);

    // 시뮬레이션 업데이트
    simulation.on('tick', () => {
      link
        .attr('x1', d => d.source.x)
        .attr('y1', d => d.source.y)
        .attr('x2', d => d.target.x)
        .attr('y2', d => d.target.y);

      linkLabel
        .attr('x', d => (d.source.x + d.target.x) / 2)
        .attr('y', d => (d.source.y + d.target.y) / 2);

      node
        .attr('cx', d => d.x)
        .attr('cy', d => d.y);

      nodeLabel
        .attr('x', d => d.x)
        .attr('y', d => d.y);
    });

    // 드래그 함수들
    function dragstarted(event, d) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      d.fx = d.x;
      d.fy = d.y;
    }

    function dragged(event, d) {
      d.fx = event.x;
      d.fy = event.y;
    }

    function dragended(event, d) {
      if (!event.active) simulation.alphaTarget(0);
      d.fx = null;
      d.fy = null;
    }
  };

  if (loading) return <div className="p-4">로딩 중...</div>;

  return (
    <div className="p-4">
      <div className="mb-4">
        <h2 className="text-xl font-bold mb-2">그래프 뷰</h2>
        
        {/* 컨트롤 패널 */}
        <div className="flex gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium mb-1">관계 필터:</label>
            <select
              value={relationFilter}
              onChange={(e) => setRelationFilter(e.target.value)}
              className="px-3 py-1 border rounded"
            >
              <option value="all">모든 관계</option>
              <option value="parent-of">부모-자식</option>
              <option value="tag">태그</option>
              <option value="ref">참조</option>
              <option value="part-of">부분</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1">검색:</label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="노드 이름 또는 ID"
              className="px-3 py-1 border rounded"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={loadGraph}
              className="px-3 py-1 bg-blue-500 text-white rounded"
            >
              새로고침
            </button>
          </div>
        </div>

        {/* 범례 */}
        <div className="mb-4 p-3 bg-gray-50 rounded">
          <h3 className="font-medium mb-2">범례:</h3>
          <div className="flex gap-4 text-sm">
            <div className="flex items-center gap-1">
              <div className="w-4 h-4 bg-yellow-400 rounded-full"></div>
              <span>디렉토리</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-green-400 rounded-full"></div>
              <span>파일</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-red-400 rounded-full"></div>
              <span>뷰</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-8 h-0.5 bg-gray-600"></div>
              <span>부모-자식</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-8 h-0.5 bg-red-400 border-dashed border-t-2"></div>
              <span>기타 관계</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex gap-4">
        {/* 그래프 */}
        <div className="flex-1">
          <svg ref={svgRef} className="border rounded"></svg>
        </div>

        {/* 사이드 패널 */}
        {selectedNode && (
          <div className="w-80 p-4 bg-gray-50 rounded">
            <h3 className="font-bold text-lg mb-2">노드 정보</h3>
            <div className="space-y-2 text-sm">
              <div><strong>ID:</strong> {selectedNode.id}</div>
              <div><strong>이름:</strong> {selectedNode.name}</div>
              <div><strong>타입:</strong> {selectedNode.type}</div>
              <div><strong>크기:</strong> {selectedNode.size} bytes</div>
              <div><strong>수정일:</strong> {new Date(selectedNode.mtime).toLocaleString()}</div>
              
              {selectedNode.xattrs && Object.keys(selectedNode.xattrs).length > 0 && (
                <div>
                  <strong>확장 속성:</strong>
                  <pre className="mt-1 p-2 bg-white rounded text-xs overflow-auto max-h-32">
                    {JSON.stringify(selectedNode.xattrs, null, 2)}
                  </pre>
                </div>
              )}

              {/* 연결 정보 */}
              {graph && (
                <div>
                  <strong>연결:</strong>
                  <div className="mt-1 space-y-1">
                    {graph.edges
                      .filter(edge => edge.parent === selectedNode.id || edge.child === selectedNode.id)
                      .map(edge => (
                        <div key={edge.id} className="text-xs bg-white p-1 rounded">
                          {edge.parent === selectedNode.id 
                            ? `→ ${graph.objects.find(obj => obj.id === edge.child)?.name} (${edge.rel})`
                            : `← ${graph.objects.find(obj => obj.id === edge.parent)?.name} (${edge.rel})`
                          }
                        </div>
                      ))
                    }
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Graph;
