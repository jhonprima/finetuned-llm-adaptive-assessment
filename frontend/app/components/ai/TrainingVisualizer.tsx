"use client";

import { useState } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ComposedChart
} from 'recharts';
import { 
  Activity, Zap, TrendingDown, Layers, Clock, UploadCloud, 
  Cpu, Thermometer, FileJson, Gauge, MousePointerClick
} from 'lucide-react';

// --- 1. DEFINISI TIPE DATA ---
interface LogEntry {
  step: number;
  epoch: number;
  timestamp: string;
  loss?: number;          
  eval_loss?: number;     
  learning_rate?: number;
  grad_norm?: number;
  gpu_power_watts?: number;
  gpu_clock_mhz?: number;
}

// --- 2. CUSTOM TOOLTIP (Agar Nilai Validation Muncul) ---
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-3 border border-gray-200 shadow-xl rounded-xl text-sm z-50">
        <p className="font-bold text-gray-700 mb-2 border-b pb-1">Step: {label}</p>
        {payload.map((entry: any, index: number) => {
          // Skip jika nilainya null/undefined
          if (entry.value === undefined || entry.value === null) return null;

          return (
            <div key={index} className="flex items-center gap-2 mb-1">
              <div 
                className="w-3 h-3 rounded-full" 
                style={{ backgroundColor: entry.color }}
              ></div>
              <span className="text-gray-600 font-medium">
                {entry.name}: 
              </span>
              <span className="font-bold ml-auto text-gray-900">
                {/* Format angka: Loss pakai Scientific, Power pakai Integer, lainnya desimal */}
                {typeof entry.value === 'number' 
                  ? (entry.dataKey === 'loss' || entry.dataKey === 'eval_loss' || entry.dataKey === 'learning_rate'
                      ? entry.value.toExponential(2) 
                      : entry.value.toFixed(2)) 
                  : entry.value}
              </span>
            </div>
          );
        })}
      </div>
    );
  }
  return null;
};

export default function ThesisLogViewer() {
  const [data, setData] = useState<LogEntry[]>([]);
  const [fileName, setFileName] = useState<string>("");
  const [activeTab, setActiveTab] = useState<'loss' | 'training' | 'hardware'>('loss');

  // --- 3. FUNGSI UPLOAD & MERGE DATA (FIX UTAMA) ---
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();

    reader.onload = (e) => {
      const text = e.target.result as string;
      const lines = text.split('\n');
      
      // Gunakan Object Map untuk menggabungkan data berdasarkan 'step'
      const mergedDataMap: { [key: number]: LogEntry } = {};
      
      lines.forEach((line) => {
        if (!line.trim()) return;
        try {
          const json = JSON.parse(line);
          if (json.step !== undefined) {
            // Jika step ini sudah ada, gabungkan datanya (merge)
            if (mergedDataMap[json.step]) {
                mergedDataMap[json.step] = { ...mergedDataMap[json.step], ...json };
            } else {
                // Jika belum ada, buat entry baru
                mergedDataMap[json.step] = json;
            }
          }
        } catch (err) {
          console.warn("Skip baris error:", line);
        }
      });

      // Ubah Map kembali menjadi Array dan urutkan
      const sortedData = Object.values(mergedDataMap).sort((a, b) => a.step - b.step);
      setData(sortedData);
    };
    reader.readAsText(file);
  };

  // Hitung Data Ringkasan (Safe Check)
  const lastLog = data.length > 0 ? data[data.length - 1] : null;
  const bestLoss = data.length > 0 ? Math.min(...data.filter(d => d.loss).map(d => d.loss!)) : 0;
  const avgPower = data.length > 0 
    ? (data.reduce((acc, curr) => acc + (curr.gpu_power_watts || 0), 0) / data.length).toFixed(0) 
    : 0;

  // Helper Container Grafik
  const renderChartContainer = (children: React.ReactNode) => (
    <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm h-[500px]">
      <ResponsiveContainer width="100%" height="100%">
        {children as any}
      </ResponsiveContainer>
    </div>
  );

  // --- TAMPILAN UPLOAD ---
  if (data.length === 0) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 bg-gray-50 rounded-3xl border-2 border-dashed border-gray-300 hover:border-blue-400 transition-all">
        <div className="bg-blue-100 p-5 rounded-full mb-4">
            <UploadCloud size={40} className="text-blue-600" />
        </div>
        <h2 className="text-xl font-bold text-gray-800 mb-2">Upload Log Training (.jsonl)</h2>
        <label className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-xl shadow-lg transition-transform hover:scale-105 active:scale-95 flex items-center gap-2">
            <FileJson size={18}/> Pilih File
            <input type="file" accept=".jsonl,.json,.txt" className="hidden" onChange={handleFileUpload}/>
        </label>
      </div>
    );
  }

  // --- TAMPILAN DASHBOARD ---
  return (
    <div className="space-y-6 pb-20">
        
        {/* HEADER RINGKASAN */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
            <div className="flex justify-between items-start mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        <Activity className="text-blue-600"/> Monitor Hasil Training
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">Total Data: {data.length} Steps (Merged)</p>
                </div>
                <button 
                    onClick={() => setData([])} 
                    className="px-4 py-2 text-sm text-red-600 bg-red-50 hover:bg-red-100 rounded-lg font-medium transition"
                >
                    Reset Data
                </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <SummaryCard icon={<TrendingDown/>} label="Best Loss" value={bestLoss ? bestLoss.toFixed(4) : "N/A"} color="blue" />
                <SummaryCard icon={<Clock/>} label="Epoch Akhir" value={lastLog?.epoch ? lastLog.epoch.toFixed(2) : "0.00"} color="green" />
                <SummaryCard icon={<Zap/>} label="Avg Power" value={`${avgPower} W`} color="orange" />
                {/* FIX UNDEFINED MHZ: Menggunakan fallback ?? 0 */}
                <SummaryCard icon={<Gauge/>} label="GPU Clock" value={`${lastLog?.gpu_clock_mhz ?? 0} MHz`} color="purple" />
            </div>
        </div>

        {/* AREA GRAFIK */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="flex border-b border-gray-100 bg-gray-50/50">
                <TabButton active={activeTab === 'loss'} onClick={() => setActiveTab('loss')} label="1. Kualitas Model (Loss)" icon={<TrendingDown size={16}/>} />
                <TabButton active={activeTab === 'training'} onClick={() => setActiveTab('training')} label="2. Stabilitas (Grad & LR)" icon={<Activity size={16}/>} />
                <TabButton active={activeTab === 'hardware'} onClick={() => setActiveTab('hardware')} label="3. Hardware" icon={<Cpu size={16}/>} />
            </div>

            <div className="p-6">
                {/* GRAFIK 1: LOSS CURVE */}
                {activeTab === 'loss' && (
                    <>
                        <div className="mb-4 flex items-center gap-2 text-sm text-gray-600 bg-blue-50 p-3 rounded-lg border border-blue-100">
                            <MousePointerClick size={16} className="text-blue-500"/>
                            <span>Data Validation Loss (Merah) sekarang sudah digabung. Arahkan ke titik merah.</span>
                        </div>
                        {renderChartContainer(
                            <ComposedChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6"/>
                                <XAxis dataKey="step" label={{ value: 'Steps', position: 'insideBottomRight', offset: -5 }} tick={{fontSize: 12}}/>
                                <YAxis label={{ value: 'Loss Value', angle: -90, position: 'insideLeft' }} tick={{fontSize: 12}}/>
                                
                                <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#94a3b8', strokeWidth: 1 }} />
                                <Legend verticalAlign="top" height={36}/>

                                <Line 
                                    type="monotone" 
                                    dataKey="loss" 
                                    stroke="#2563eb" 
                                    strokeWidth={3} 
                                    dot={false} 
                                    name="Training Loss" 
                                    connectNulls 
                                />

                                <Line 
                                    type="monotone" 
                                    dataKey="eval_loss" 
                                    stroke="#dc2626" 
                                    strokeWidth={3} 
                                    name="Validation Loss (Ujian)" 
                                    connectNulls={true} 
                                    dot={{ r: 5, fill: '#dc2626', strokeWidth: 2, stroke: '#fff' }} 
                                    activeDot={{ r: 8 }}
                                />
                            </ComposedChart>
                        )}
                    </>
                )}

                {/* GRAFIK 2: TRAINING METRICS */}
                {activeTab === 'training' && renderChartContainer(
                    <ComposedChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6"/>
                        <XAxis dataKey="step" />
                        <YAxis yAxisId="left" stroke="#16a34a" tickFormatter={(val) => val.toExponential(1)} label={{ value: 'Learning Rate', angle: -90, position: 'insideLeft' }}/>
                        <YAxis yAxisId="right" orientation="right" stroke="#9333ea" label={{ value: 'Gradient Norm', angle: 90, position: 'insideRight' }}/>
                        <Tooltip content={<CustomTooltip />} />
                        <Legend verticalAlign="top" height={36}/>
                        <Line yAxisId="left" type="monotone" dataKey="learning_rate" stroke="#16a34a" strokeWidth={2} dot={false} name="Learning Rate" />
                        <Line yAxisId="right" type="monotone" dataKey="grad_norm" stroke="#9333ea" strokeWidth={2} dot={false} name="Gradient Norm" strokeDasharray="5 5" />
                    </ComposedChart>
                )}

                {/* GRAFIK 3: HARDWARE */}
                {activeTab === 'hardware' && renderChartContainer(
                    <ComposedChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6"/>
                        <XAxis dataKey="step" label={{ value: 'Steps', position: 'insideBottomRight', offset: -5 }}/>
                        <YAxis yAxisId="left" stroke="#ea580c" label={{ value: 'Power (Watt)', angle: -90, position: 'insideLeft' }} domain={[0, 'auto']} />
                        {/* FIX: Set Domain 0-2500 agar Clock Speed tidak terpotong */}
                        <YAxis yAxisId="right" orientation="right" stroke="#0891b2" label={{ value: 'Clock Speed (MHz)', angle: 90, position: 'insideRight' }} domain={[0, 2500]} />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend verticalAlign="top" height={36}/>
                        <Line yAxisId="left" type="monotone" dataKey="gpu_power_watts" stroke="#ea580c" strokeWidth={2} dot={false} name="GPU Power (Watt)" />
                        <Line yAxisId="right" type="step" dataKey="gpu_clock_mhz" stroke="#0891b2" strokeWidth={3} dot={false} name="Clock Speed (MHz)" connectNulls={true} />
                    </ComposedChart>
                )}
            </div>
        </div>
    </div>
  );
}

// --- KOMPONEN KECIL ---
function SummaryCard({ icon, label, value, color }: any) {
    const colors: any = {
        blue: "bg-blue-50 text-blue-600 border-blue-100",
        green: "bg-green-50 text-green-600 border-green-100",
        orange: "bg-orange-50 text-orange-600 border-orange-100",
        purple: "bg-purple-50 text-purple-600 border-purple-100",
    };
    return (
        <div className={`p-5 rounded-2xl border ${colors[color]} transition hover:shadow-md`}>
            <div className="flex items-center gap-2 mb-2 font-bold text-xs uppercase tracking-wider opacity-80">
                {icon} {label}
            </div>
            <div className="text-3xl font-extrabold text-gray-800">{value}</div>
        </div>
    );
}

function TabButton({ active, onClick, label, icon }: any) {
    return (
        <button 
            onClick={onClick}
            className={`flex-1 py-4 text-sm font-bold flex items-center justify-center gap-2 transition-all border-b-2 
                ${active ? 'bg-white text-blue-600 border-blue-600 shadow-sm' : 'text-gray-500 border-transparent hover:bg-white hover:text-gray-700'}
            `}
        >
            {icon} {label}
        </button>
    );
}