import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ArrowUp, ArrowDown, RefreshCw, TrendingUp, Calendar, DollarSign, Activity, X, ZoomIn } from 'lucide-react';

/**
 * 简单的 Sparkline 组件 (迷你趋势图)
 * 用于卡片上的预览
 */
const Sparkline = ({ data, color = "#3b82f6" }) => {
  // 修改：使用 <= 1 替代 < 2 以避免部分环境下的 HTML 解析错误
  if (!data || data.length <= 1) return null;

  const height = 40;
  const width = 120;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;

  const points = data.map((val, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((val - min) / range) * height;
    return `${x},${y}`;
  }).join(' ');

  return (
    <svg width={width} height={height} className="overflow-visible">
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

/**
 * 交互式详细图表组件
 * 支持鼠标悬停显示具体数据
 */
const InteractiveChart = ({ data, currency, baseCurrency, color = "#2563eb" }) => {
  const [activePoint, setActivePoint] = useState(null);
  const [cursorX, setCursorX] = useState(0);
  const containerRef = useRef(null);
  
  // SVG 视图尺寸
  const width = 600;
  const height = 300;
  const padding = { top: 20, bottom: 40, left: 40, right: 20 };
  
  // 修改：使用 <= 1 替代 < 2
  if (!data || data.length <= 1) return <div className="text-center p-10 text-gray-400">暂无详细数据</div>;

  const values = data.map(d => d.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  // 坐标映射函数
  const getX = (index) => (index / (data.length - 1)) * chartWidth + padding.left;
  const getY = (value) => height - padding.bottom - ((value - min) / range) * chartHeight;

  // 生成折线路径
  const points = data.map((d, i) => `${getX(i)},${getY(d.value)}`).join(' ');

  // 处理鼠标移动
  const handleMouseMove = (e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    
    // 计算鼠标在 SVG 内部的相对 X 坐标 (考虑缩放)
    const scaleX = width / rect.width; 
    const mouseX = (e.clientX - rect.left) * scaleX;

    // 找到最近的数据点索引
    const rawIndex = ((mouseX - padding.left) / chartWidth) * (data.length - 1);
    let index = Math.round(rawIndex);
    
    // 限制边界
    index = Math.max(0, Math.min(index, data.length - 1));
    
    setActivePoint(data[index]);
    setCursorX(getX(index));
  };

  return (
    <div className="w-full relative select-none">
       {/* 标题 */}
       <div className="mb-4 text-center">
         <h3 className="text-lg font-bold text-gray-800">{baseCurrency} 对 {currency} 汇率走势</h3>
         <p className="text-xs text-gray-500">移动鼠标查看详情</p>
       </div>

       {/* 图表容器 */}
       <div 
         ref={containerRef}
         className="relative w-full aspect-[2/1] bg-gray-50 rounded-lg border border-gray-100"
         onMouseMove={handleMouseMove}
         onMouseLeave={() => setActivePoint(null)}
         onTouchMove={(e) => handleMouseMove(e.touches[0])} // 简单的移动端支持
       >
         <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full cursor-crosshair block">
           {/* 背景网格线 (简易) */}
           {[0, 0.25, 0.5, 0.75, 1].map(t => (
             <line 
               key={t}
               x1={padding.left} 
               y1={padding.top + t * chartHeight} 
               x2={width - padding.right} 
               y2={padding.top + t * chartHeight} 
               stroke="#e5e7eb" 
               strokeDasharray="4 4"
             />
           ))}

           {/* 底部日期轴线 */}
           <line x1={padding.left} y1={height - padding.bottom} x2={width - padding.right} y2={height - padding.bottom} stroke="#9ca3af" />

           {/* 主要折线 */}
           <polyline
             points={points}
             fill="none"
             stroke={color}
             strokeWidth="3"
             strokeLinecap="round"
             strokeLinejoin="round"
           />

           {/* 交互状态: 激活点和十字线 */}
           {activePoint && (
             <>
               <line 
                 x1={cursorX} y1={padding.top} 
                 x2={cursorX} y2={height - padding.bottom} 
                 stroke="#6b7280" 
                 strokeDasharray="4 4" 
                 strokeWidth="1.5"
               />
               <circle 
                 cx={cursorX} 
                 cy={getY(activePoint.value)} 
                 r="6" 
                 fill="white" 
                 stroke={color} 
                 strokeWidth="3" 
               />
             </>
           )}
           
           {/* Y轴标签 (最大值和最小值) */}
           <text x={padding.left - 5} y={padding.top + 5} textAnchor="end" fontSize="10" fill="#9ca3af">{max.toFixed(3)}</text>
           <text x={padding.left - 5} y={height - padding.bottom} textAnchor="end" fontSize="10" fill="#9ca3af">{min.toFixed(3)}</text>
         </svg>

         {/* 悬浮提示框 (Tooltip) - 使用 HTML 绝对定位覆盖在 SVG 上 */}
         {activePoint && (
           <div 
             className="absolute bg-gray-900 text-white text-xs p-2 rounded shadow-xl pointer-events-none z-10 whitespace-nowrap"
             style={{ 
               left: `${(cursorX / width) * 100}%`, 
               top: `${(getY(activePoint.value) / height) * 100}%`,
               transform: 'translate(-50%, -130%)' // 向上偏移显示
             }}
           >
             <div className="font-bold text-gray-300 mb-1">{activePoint.date}</div>
             <div className="text-sm font-mono">1 {baseCurrency} = <span className="text-white font-bold">{activePoint.value}</span> {currency}</div>
           </div>
         )}
       </div>
       
       <div className="flex justify-between text-xs text-gray-400 mt-2 px-4">
         <span>{data[0]?.date}</span>
         <span>{data[data.length - 1]?.date}</span>
       </div>
    </div>
  );
};


const CurrencyTracker = () => {
  const [baseCurrency, setBaseCurrency] = useState('CNY');
  // 默认时间范围
  const [timeRange, setTimeRange] = useState('1M'); 
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [historicalData, setHistoricalData] = useState({});
  // 新增状态：控制详情弹窗
  const [selectedCurrency, setSelectedCurrency] = useState(null);
  // [新增] 用于控制切换时间刻度时的过渡状态
  const [isSwitchingRange, setIsSwitchingRange] = useState(false);

  // 自动注入 Tailwind CSS
  useEffect(() => {
    const checkAndLoadTailwind = () => {
      if (!window.tailwind && !document.querySelector('#tailwind-cdn')) {
        console.log("Loading Tailwind CSS...");
        const script = document.createElement('script');
        script.id = 'tailwind-cdn';
        script.src = "https://cdn.tailwindcss.com";
        document.head.appendChild(script);
      }
    };
    checkAndLoadTailwind();
  }, []);

  const currencies = useMemo(() => ['USD', 'CNY', 'AUD'], []);

  const getPastDate = (days) => {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return date.toISOString().split('T')[0];
  };

  // [新增] 处理时间切换的函数，增加人为延迟以优化体验
  const handleTimeRangeChange = (newRange) => {
    if (newRange === timeRange) return;
    
    setIsSwitchingRange(true);
    // 模拟300ms的计算/加载延迟，提供视觉缓冲
    setTimeout(() => {
      setTimeRange(newRange);
      setIsSwitchingRange(false);
    }, 300);
  };

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const startDate = getPastDate(370); 
        const targets = currencies.filter(c => c !== baseCurrency).join(',');
        const url = `https://api.frankfurter.dev/v1/${startDate}..?from=${baseCurrency}&to=${targets}`;
        
        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch rates');
        
        const data = await response.json();
        const processed = {};
        const dates = Object.keys(data.rates).sort();
        
        currencies.filter(c => c !== baseCurrency).forEach(target => {
          processed[target] = [];
        });

        dates.forEach(date => {
          const ratesForDay = data.rates[date];
          Object.keys(ratesForDay).forEach(targetCurrency => {
            if (processed[targetCurrency]) {
              processed[targetCurrency].push({
                date: date,
                value: ratesForDay[targetCurrency]
              });
            }
          });
        });

        setHistoricalData(processed);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [baseCurrency, currencies]);

  const getCurrencyStats = (currencyCode) => {
    const history = historicalData[currencyCode];
    if (!history || history.length <= 1) return null;

    const current = history[history.length - 1]; 
    let previous;
    const totalPoints = history.length;
    
    let sliceDays = 30; 

    if (timeRange === '1D') {
      previous = history[totalPoints - 2];
      sliceDays = 5; 
    } else if (timeRange === '1W') {
      previous = history[Math.max(0, totalPoints - 6)]; 
      sliceDays = 7; 
    } else if (timeRange === '1M') {
      previous = history[Math.max(0, totalPoints - 22)]; 
      sliceDays = 30; 
    } else {
      previous = history[0]; 
      sliceDays = 365; 
    }

    if (!previous) previous = current;

    const change = current.value - previous.value;
    const percentChange = ((change / previous.value) * 100).toFixed(2);
    const trend = change >= 0 ? 'up' : 'down';
    const chartData = history.slice(-sliceDays).map(h => h.value);

    return {
      current: current.value,
      previous: previous.value,
      change,
      percentChange,
      trend,
      date: current.date,
      chartData,
      fullHistory: history 
    };
  };

  const CurrencyCard = ({ targetCurrency }) => {
    // [修改] 如果正在切换时间（或初始加载），显示骨架屏
    if (loading || isSwitchingRange) {
      return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 h-[140px] flex flex-col justify-between animate-pulse">
          <div className="flex justify-between items-start">
            <div className="flex gap-3">
              <div className="w-10 h-10 bg-gray-200 rounded-lg"></div>
              <div className="space-y-2">
                <div className="w-20 h-4 bg-gray-200 rounded"></div>
                <div className="w-24 h-8 bg-gray-200 rounded"></div>
              </div>
            </div>
            <div className="w-16 h-6 bg-gray-200 rounded"></div>
          </div>
          <div className="flex justify-between items-end">
            <div className="space-y-1">
               <div className="w-12 h-3 bg-gray-200 rounded"></div>
               <div className="w-16 h-3 bg-gray-200 rounded"></div>
            </div>
            <div className="w-28 h-10 bg-gray-200 rounded"></div>
          </div>
        </div>
      );
    }

    const stats = getCurrencyStats(targetCurrency);
    if (!stats) return <div className="h-[140px] bg-gray-100 rounded-lg animate-pulse"></div>;

    const isPositive = stats.trend === 'up';
    const colorClass = isPositive ? 'text-green-600' : 'text-red-600';
    const bgColorClass = isPositive ? 'bg-green-50' : 'bg-red-50';

    return (
      <div 
        className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 hover:shadow-md transition-shadow duration-200 group relative"
      >
        {/* [新增] 添加 key 和动画类，实现平滑的淡入上浮效果 */}
        <div key={timeRange} className="animate-[fadeUp_0.4s_ease-out]">
          <div className="flex justify-between items-start mb-4">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${bgColorClass}`}>
                <DollarSign className={`w-6 h-6 ${colorClass}`} />
              </div>
              <div>
                <h3 className="text-gray-500 text-sm font-medium">
                  {baseCurrency} / {targetCurrency}
                </h3>
                <p className="text-2xl font-bold text-gray-900">{stats.current}</p>
              </div>
            </div>
            <div className={`flex items-center ${colorClass} text-sm font-bold px-2 py-1 rounded bg-opacity-10`}>
              {isPositive ? <ArrowUp size={16} /> : <ArrowDown size={16} />}
              <span className="ml-1">{stats.percentChange}%</span>
            </div>
          </div>

          <div className="flex justify-between items-end">
            <div className="text-xs text-gray-400">
              <p>{timeRange === '1D' ? '上日' : timeRange === '1W' ? '上周' : timeRange === '1M' ? '上月' : '去年'}对比</p>
              <p>{stats.date}</p>
            </div>
            <div 
              className="p-1 cursor-pointer hover:opacity-80 transition-opacity relative"
              onClick={() => setSelectedCurrency(targetCurrency)}
              title="点击查看详细图表"
            >
               <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-white/50 backdrop-blur-[1px]">
                  <ZoomIn className="text-blue-600 w-6 h-6" />
               </div>
               <Sparkline data={stats.chartData} color={isPositive ? '#16a34a' : '#dc2626'} />
            </div>
          </div>
        </div>
        
        {/* 定义内联样式动画 */}
        <style>{`
          @keyframes fadeUp {
            from { opacity: 0; transform: translateY(8px); }
            to { opacity: 1; transform: translateY(0); }
          }
        `}</style>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8 font-sans text-gray-800">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2 text-gray-900">
              <Activity className="text-blue-600" />
              汇率看板
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              追踪 USD, CNY, AUD 实时汇率与历史波动
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="flex items-center bg-gray-100 rounded-lg p-1">
              {currencies.map(curr => (
                <button
                  key={curr}
                  onClick={() => setBaseCurrency(curr)}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                    baseCurrency === curr 
                      ? 'bg-white text-blue-600 shadow-sm' 
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {curr}
                </button>
              ))}
            </div>
            
            <button 
              onClick={() => setBaseCurrency(baseCurrency)} 
              className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-colors"
            >
              <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex justify-end">
          <div className="inline-flex bg-white rounded-lg shadow-sm border border-gray-200 p-1">
            {['1D', '1W', '1M', '1Y'].map((range) => (
              <button
                key={range}
                // [修改] 使用新的处理函数 handleTimeRangeChange
                onClick={() => handleTimeRangeChange(range)}
                className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  timeRange === range
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                {range === '1D' ? '1天' : range === '1W' ? '1周' : range === '1M' ? '1月' : '1年'}
              </button>
            ))}
          </div>
        </div>

        {/* Cards */}
        {error ? (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl">
            加载失败: {error}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {currencies
              .filter(c => c !== baseCurrency)
              .map(target => (
                <CurrencyCard key={target} targetCurrency={target} />
              ))}
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-start gap-3">
          <Calendar className="text-blue-600 mt-1 flex-shrink-0" size={20} />
          <div>
            <h4 className="font-semibold text-blue-900 text-sm">PTE & 量化学习笔记</h4>
            <p className="text-blue-800 text-sm mt-1 leading-relaxed">
              在这个交互式图表中，你可以观察到汇率的 <strong>Trends (趋势)</strong> 和 <strong>Volatility (波动性)</strong>。
              尝试将鼠标悬停在图表上，这种逐点查看数据的方式类似于量化中的 <strong>Backtesting (回测)</strong> 逐日检查。
            </p>
          </div>
        </div>
      </div>

      {/* Modal / Popup for Detailed View */}
      {selectedCurrency && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm transition-opacity" onClick={() => setSelectedCurrency(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl p-6 relative animate-in fade-in zoom-in duration-200" onClick={e => e.stopPropagation()}>
            <InteractiveChart 
              data={historicalData[selectedCurrency]} 
              currency={selectedCurrency}
              baseCurrency={baseCurrency}
            />
            {/* 将关闭按钮移到最后并添加 z-50 确保层级最高 */}
            <button 
              type="button"
              onClick={() => setSelectedCurrency(null)}
              className="absolute top-4 right-4 z-50 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full"
              aria-label="Close"
            >
              <X size={24} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CurrencyTracker;