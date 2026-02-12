
import React, { useState, useEffect, useMemo } from 'react';
import { TripEntry, TripEntryFormData } from './types';
import Dashboard from './components/Dashboard';
import TripTable from './components/TripTable';
import TripForm from './components/TripForm';
import { analyzeFleetPerformance } from './services/geminiService';

// Main Application Component
const App: React.FC = () => {
  const [trips, setTrips] = useState<TripEntry[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<string>('');
  const [loadingAi, setLoadingAi] = useState(false);
  const [filterPlaca, setFilterPlaca] = useState<string>('Todas');

  // Load trips from localStorage on initial mount
  useEffect(() => {
    const saved = localStorage.getItem('fleet_trips');
    if (saved) {
      try {
        setTrips(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse trips from storage", e);
      }
    }
  }, []);

  // Sync trips to localStorage whenever the state changes
  useEffect(() => {
    localStorage.setItem('fleet_trips', JSON.stringify(trips));
  }, [trips]);

  // Extract unique plates for the filter dropdown and form suggestions
  const uniquePlacas = useMemo(() => {
    const placas = Array.from(new Set(trips.map(t => t.placa.toUpperCase())));
    return placas.sort();
  }, [trips]);

  // Filter trips based on selected plate
  const filteredTrips = useMemo(() => {
    if (filterPlaca === 'Todas') return trips;
    return trips.filter(t => t.placa.toUpperCase() === filterPlaca.toUpperCase());
  }, [trips, filterPlaca]);

  // Handle adding a new trip entry
  const handleAddTrip = (formData: TripEntryFormData) => {
    const newTrip: TripEntry = {
      ...formData,
      id: crypto.randomUUID(),
      saldo: formData.frete - (formData.comissao + formData.combustivel + formData.pedagio + formData.despesa + formData.adiantamento)
    };
    setTrips(prev => [newTrip, ...prev]);
    setShowForm(false);
  };

  // Handle deleting a trip entry
  const handleDeleteTrip = (id: string) => {
    if (window.confirm("Tem certeza que deseja excluir esta viagem?")) {
      setTrips(prev => prev.filter(t => t.id !== id));
    }
  };

  // Function to export data to CSV (compatible with Google Sheets)
  const exportToCSV = () => {
    if (filteredTrips.length === 0) {
      alert("Não há dados para exportar.");
      return;
    }

    const headers = [
      "Data", "Placa", "Peso (t)", "Vlr Tonelada", "Frete Bruto", 
      "Comissão", "Combustível", "Pedágio", "Despesas", 
      "Adiantamento", "Saldo Líquido", "KM Inicial", "KM Final", "Observação"
    ];

    const rows = filteredTrips.map(t => [
      new Date(t.data).toLocaleDateString('pt-BR'),
      t.placa.toUpperCase(),
      t.peso.toString().replace('.', ','),
      t.valorTonelada.toString().replace('.', ','),
      t.frete.toString().replace('.', ','),
      t.comissao.toString().replace('.', ','),
      t.combustivel.toString().replace('.', ','),
      t.pedagio.toString().replace('.', ','),
      t.despesa.toString().replace('.', ','),
      t.adiantamento.toString().replace('.', ','),
      t.saldo.toString().replace('.', ','),
      t.kmInicio,
      t.kmFinal,
      `"${(t.observacao || '').replace(/"/g, '""')}"`
    ]);

    // Use semicolon as separator for better Portuguese Excel/Sheets compatibility
    const csvContent = [
      headers.join(';'),
      ...rows.map(row => row.join(';'))
    ].join('\n');

    const blob = new Blob(["\ufeff" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    const fileName = `TransMartins_Relatorio_${filterPlaca}_${new Date().toISOString().split('T')[0]}.csv`;
    
    link.setAttribute("href", url);
    link.setAttribute("download", fileName);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Trigger Gemini AI analysis
  const runAnalysis = async () => {
    const dataToAnalyze = filteredTrips.length > 0 ? filteredTrips : trips;
    if (dataToAnalyze.length === 0) return;
    
    setLoadingAi(true);
    try {
      const result = await analyzeFleetPerformance(dataToAnalyze);
      setAiAnalysis(result);
    } catch (error) {
      console.error("Analysis failure:", error);
      setAiAnalysis("Erro ao gerar análise de frota. Tente novamente mais tarde.");
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-20">
      {/* App Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-emerald-600 p-2 rounded-lg flex items-center justify-center shadow-lg shadow-emerald-200">
              <i className="fas fa-truck-loading text-white text-lg"></i>
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight text-slate-900">
                Trans <span className="text-emerald-600">Martins</span>
              </h1>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider -mt-1">Gestão de Transporte</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Filter Dropdown */}
            <div className="hidden md:flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
              <label htmlFor="placa-filter" className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Placa:</label>
              <select 
                id="placa-filter"
                value={filterPlaca}
                onChange={(e) => setFilterPlaca(e.target.value)}
                className="bg-transparent text-sm font-bold text-slate-700 outline-none cursor-pointer"
              >
                <option value="Todas">Todas</option>
                {uniquePlacas.map(placa => (
                  <option key={placa} value={placa}>{placa}</option>
                ))}
              </select>
            </div>

            <button 
              onClick={exportToCSV}
              title="Exportar para Planilha (CSV)"
              className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 p-2.5 rounded-xl transition-all flex items-center gap-2"
            >
              <i className="fas fa-file-excel text-emerald-600"></i>
              <span className="hidden lg:inline text-sm font-bold">Exportar Planilha</span>
            </button>

            <button 
              onClick={() => setShowForm(true)}
              className="bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white px-5 py-2.5 rounded-xl font-bold transition-all flex items-center gap-2 shadow-md shadow-emerald-100"
            >
              <i className="fas fa-plus-circle"></i> 
              <span className="hidden sm:inline">Novo Lançamento</span>
              <span className="sm:hidden">Novo</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        
        {/* Mobile Filter */}
        <div className="md:hidden bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Veículo</span>
          <select 
            value={filterPlaca}
            onChange={(e) => setFilterPlaca(e.target.value)}
            className="bg-slate-100 px-3 py-2 rounded-lg text-sm font-bold text-slate-700 outline-none"
          >
            <option value="Todas">Todas as Placas</option>
            {uniquePlacas.map(placa => (
              <option key={placa} value={placa}>{placa}</option>
            ))}
          </select>
        </div>

        {/* Gemini AI Insights Section */}
        <section className="relative overflow-hidden bg-slate-900 rounded-3xl p-8 text-white shadow-2xl border border-slate-800">
          <div className="absolute top-0 right-0 p-12 opacity-5 rotate-12 pointer-events-none">
            <i className="fas fa-robot text-[14rem]"></i>
          </div>
          
          <div className="relative z-10 grid lg:grid-cols-3 gap-8 items-center">
            <div className="lg:col-span-1 lg:border-r lg:border-slate-800 lg:pr-8">
              <div className="flex items-center gap-3 mb-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                  <i className="fas fa-magic"></i>
                </span>
                <h2 className="text-xl font-bold">IA Analytics</h2>
              </div>
              <p className="text-slate-400 text-sm mb-6 leading-relaxed">
                Análise inteligente para {filterPlaca === 'Todas' ? 'toda a frota' : `o veículo ${filterPlaca}`}. Identifique gargalos e aumente sua margem.
              </p>
              <button 
                onClick={runAnalysis}
                disabled={loadingAi || filteredTrips.length === 0}
                className={`w-full py-3.5 rounded-xl font-bold transition-all flex items-center justify-center gap-3 
                  ${loadingAi ? 'bg-slate-800 text-slate-500' : 'bg-white text-slate-900 hover:bg-emerald-50 hover:shadow-xl active:scale-95'}
                  disabled:opacity-30 disabled:cursor-not-allowed`}
              >
                {loadingAi ? (
                  <>
                    <i className="fas fa-circle-notch fa-spin"></i> Analisando Dados...
                  </>
                ) : (
                  <>
                    <i className="fas fa-brain"></i> Gerar Insights
                  </>
                )}
              </button>
            </div>

            <div className="lg:col-span-2">
              <div className="bg-slate-800/40 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50 min-h-[160px] flex items-center">
                {aiAnalysis ? (
                  <div className="space-y-4 w-full">
                    <p className="text-emerald-50 text-sm leading-relaxed whitespace-pre-line animate-in fade-in slide-in-from-bottom-2 duration-500">
                      {aiAnalysis}
                    </p>
                    <div className="pt-4 border-t border-slate-700/50 flex items-center justify-between">
                      <span className="text-[9px] text-slate-500 uppercase tracking-widest font-black">Analista Virtual Gemini Conectado</span>
                      <i className="fas fa-shield-alt text-emerald-500/50 text-xs"></i>
                    </div>
                  </div>
                ) : (
                  <div className="w-full text-center space-y-3 py-6">
                    <div className="w-14 h-14 bg-slate-800 rounded-2xl flex items-center justify-center mx-auto border border-slate-700">
                      <i className="fas fa-microchip text-slate-600 text-xl"></i>
                    </div>
                    <p className="text-slate-500 text-sm max-w-xs mx-auto">
                      {filteredTrips.length === 0 
                        ? "Nenhum dado disponível para análise com o filtro atual." 
                        : "Dados prontos. Clique para processar a análise inteligente desta seleção."}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Financial Dashboard Metrics */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold text-slate-800">
              {filterPlaca === 'Todas' ? 'Visão Geral da Operação' : `Desempenho: ${filterPlaca}`}
            </h2>
            <div className="h-px flex-1 bg-slate-200"></div>
          </div>
          <Dashboard trips={filteredTrips} />
        </div>

        {/* Historical Records Table */}
        <div className="space-y-4 pb-12">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-800">Histórico de Lançamentos</h2>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Exibindo:</span>
              <span className="bg-emerald-600 text-white text-xs font-black px-2.5 py-1 rounded-lg shadow-sm">{filteredTrips.length}</span>
            </div>
          </div>
          <TripTable trips={filteredTrips} onDelete={handleDeleteTrip} />
        </div>
      </main>

      {/* Modal Form */}
      {showForm && (
        <TripForm 
          onClose={() => setShowForm(false)} 
          onSubmit={handleAddTrip}
          uniquePlacas={uniquePlacas}
        />
      )}
    </div>
  );
};

export default App;
