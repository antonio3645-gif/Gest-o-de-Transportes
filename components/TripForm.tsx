
import React, { useState, useEffect, useRef } from 'react';
import { TripEntryFormData } from '../types';
import { calculateRouteDistance } from '../services/geminiService';

interface Props {
  onClose: () => void;
  onSubmit: (data: TripEntryFormData) => void;
  uniquePlacas: string[];
}

type ComissaoMode = 'fixed' | 'percent';

const TripForm: React.FC<Props> = ({ onClose, onSubmit, uniquePlacas }) => {
  const [comissaoMode, setComissaoMode] = useState<ComissaoMode>('fixed');
  const [inputComissao, setInputComissao] = useState<number>(0);
  const [calculatingRoute, setCalculatingRoute] = useState(false);
  const [mapsUrl, setMapsUrl] = useState<string | undefined>(undefined);
  
  // State for plate suggestions
  const [showPlacaSuggestions, setShowPlacaSuggestions] = useState(false);
  const [filteredPlacas, setFilteredPlacas] = useState<string[]>([]);
  const placaRef = useRef<HTMLDivElement>(null);
  
  const [formData, setFormData] = useState<TripEntryFormData>({
    placa: '',
    data: new Date().toISOString().split('T')[0],
    frete: 0,
    peso: 0,
    kmInicio: 0,
    kmFinal: 0,
    valorTonelada: 0,
    comissao: 0,
    combustivel: 0,
    pedagio: 0,
    despesa: 0,
    adiantamento: 0,
    observacao: '',
    origem: '',
    destino: ''
  });

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (placaRef.current && !placaRef.current.contains(event.target as Node)) {
        setShowPlacaSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Calculate Frete automatically if Peso and Valor Tonelada are filled
  useEffect(() => {
    if (formData.peso > 0 && formData.valorTonelada > 0) {
      setFormData(prev => ({ ...prev, frete: prev.peso * prev.valorTonelada }));
    }
  }, [formData.peso, formData.valorTonelada]);

  // Update calculated commission based on mode and freight value
  useEffect(() => {
    if (comissaoMode === 'percent') {
      const calculated = (formData.frete * inputComissao) / 100;
      setFormData(prev => ({ ...prev, comissao: calculated }));
    } else {
      setFormData(prev => ({ ...prev, comissao: inputComissao }));
    }
  }, [inputComissao, comissaoMode, formData.frete]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    
    if (name === 'inputComissao') {
      setInputComissao(value === '' ? 0 : parseFloat(value));
      return;
    }

    if (name === 'placa') {
      const upValue = value.toUpperCase();
      setFormData(prev => ({ ...prev, placa: upValue }));
      
      if (upValue.length > 0) {
        const filtered = uniquePlacas.filter(p => p.includes(upValue));
        setFilteredPlacas(filtered);
        setShowPlacaSuggestions(filtered.length > 0);
      } else {
        setShowPlacaSuggestions(false);
      }
      return;
    }

    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? (value === '' ? 0 : parseFloat(value)) : value
    }));
  };

  const handleSelectPlaca = (placa: string) => {
    setFormData(prev => ({ ...prev, placa }));
    setShowPlacaSuggestions(false);
  };

  const handleCalculateRoute = async () => {
    if (!formData.origem || !formData.destino) {
      alert("Por favor, preencha a origem e o destino para calcular a distância.");
      return;
    }

    setCalculatingRoute(true);
    try {
      const { distanceKm, mapsUrl } = await calculateRouteDistance(formData.origem, formData.destino);
      if (distanceKm > 0) {
        setFormData(prev => ({
          ...prev,
          kmFinal: prev.kmInicio + distanceKm
        }));
        setMapsUrl(mapsUrl);
      } else {
        alert("Não foi possível determinar a distância. Verifique os nomes das cidades.");
      }
    } catch (error) {
      alert("Erro ao consultar o Google Maps. Tente novamente.");
    } finally {
      setCalculatingRoute(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.placa) {
      alert("Por favor, informe a placa.");
      return;
    }
    onSubmit(formData);
  };

  const currentSaldo = formData.frete - formData.comissao - formData.combustivel - formData.pedagio - formData.despesa - formData.adiantamento;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in duration-300 my-8">
        <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Nova Entrada de Transporte</h2>
            <p className="text-sm text-slate-500">Preencha os campos abaixo para registrar a viagem.</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            
            {/* Seção Rota (Google Maps Integration) */}
            <div className="md:col-span-2 space-y-4">
              <h3 className="text-xs font-bold text-blue-600 uppercase tracking-widest border-b pb-1 flex items-center gap-2">
                <i className="fas fa-map-marked-alt"></i> Planejamento de Rota
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Cidade de Origem</label>
                  <input 
                    type="text" name="origem" value={formData.origem} onChange={handleChange}
                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    placeholder="Ex: São Paulo, SP"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Cidade de Destino</label>
                  <input 
                    type="text" name="destino" value={formData.destino} onChange={handleChange}
                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    placeholder="Ex: Curitiba, PR"
                  />
                </div>
              </div>
              
              <div className="flex items-center gap-4">
                <button 
                  type="button"
                  onClick={handleCalculateRoute}
                  disabled={calculatingRoute}
                  className="flex-1 bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 px-4 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                >
                  {calculatingRoute ? (
                    <><i className="fas fa-spinner fa-spin"></i> Consultando Mapas...</>
                  ) : (
                    <><i className="fas fa-route"></i> Calcular Distância via Google Maps</>
                  )}
                </button>
                {mapsUrl && (
                  <a 
                    href={mapsUrl} target="_blank" rel="noopener noreferrer"
                    className="bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 px-4 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 transition-all"
                  >
                    <i className="fas fa-external-link-alt"></i> Ver Mapa
                  </a>
                )}
              </div>
            </div>

            {/* Seção Dados Básicos */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-emerald-600 uppercase tracking-widest border-b pb-1">Identificação</h3>
              <div ref={placaRef} className="relative">
                <label className="block text-sm font-medium text-slate-700 mb-1">Placa do Veículo</label>
                <input 
                  type="text" name="placa" value={formData.placa} onChange={handleChange} required autoComplete="off"
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500 outline-none transition-all uppercase"
                  placeholder="ABC-1234"
                  onFocus={() => {
                    if (formData.placa && filteredPlacas.length > 0) setShowPlacaSuggestions(true);
                  }}
                />
                {/* Autocomplete Suggestions */}
                {showPlacaSuggestions && (
                  <div className="absolute z-[70] w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden max-h-40 overflow-y-auto animate-in fade-in slide-in-from-top-1">
                    <div className="px-3 py-1 bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b">Sugestões de Frota</div>
                    {filteredPlacas.map(p => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => handleSelectPlaca(p)}
                        className="w-full text-left px-4 py-2 text-sm hover:bg-emerald-50 hover:text-emerald-700 transition-colors flex items-center justify-between"
                      >
                        <span className="font-bold">{p}</span>
                        <i className="fas fa-history text-[10px] text-slate-300"></i>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Data da Viagem</label>
                <input 
                  type="date" name="data" value={formData.data} onChange={handleChange} required
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">KM Inicial</label>
                  <input 
                    type="number" name="kmInicio" value={formData.kmInicio} onChange={handleChange}
                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">KM Final (Auto)</label>
                  <input 
                    type="number" name="kmFinal" value={formData.kmFinal} onChange={handleChange}
                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500 outline-none transition-all bg-slate-50 font-semibold"
                  />
                </div>
              </div>
            </div>

            {/* Seção Financeira */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-emerald-600 uppercase tracking-widest border-b pb-1">Cálculo de Frete</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Peso (Ton)</label>
                  <input 
                    type="number" step="0.01" name="peso" value={formData.peso} onChange={handleChange}
                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Vlr Tonelada</label>
                  <input 
                    type="number" step="0.01" name="valorTonelada" value={formData.valorTonelada} onChange={handleChange}
                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Valor Total Frete (Auto)</label>
                <input 
                  type="number" step="0.01" name="frete" value={formData.frete} onChange={handleChange}
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 bg-slate-50 font-bold text-emerald-700"
                />
              </div>
              
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-sm font-medium text-slate-700">Comissão</label>
                  <div className="flex bg-slate-100 rounded-md p-0.5 border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setComissaoMode('fixed')}
                      className={`px-2 py-0.5 text-[10px] font-bold rounded ${comissaoMode === 'fixed' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500'}`}
                    >
                      R$
                    </button>
                    <button
                      type="button"
                      onClick={() => setComissaoMode('percent')}
                      className={`px-2 py-0.5 text-[10px] font-bold rounded ${comissaoMode === 'percent' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500'}`}
                    >
                      %
                    </button>
                  </div>
                </div>
                <div className="relative">
                  <input 
                    type="number" step="0.01" name="inputComissao" value={inputComissao} onChange={handleChange}
                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500 outline-none transition-all pr-20"
                    placeholder={comissaoMode === 'fixed' ? "0,00" : "Ex: 10"}
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 uppercase">
                    {comissaoMode === 'fixed' ? 'Valor' : 'Porcentagem'}
                  </div>
                </div>
              </div>
            </div>

            {/* Seção Despesas */}
            <div className="md:col-span-2 space-y-4">
              <h3 className="text-xs font-bold text-red-600 uppercase tracking-widest border-b pb-1">Despesas e Adiantamentos</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Combustível</label>
                  <input 
                    type="number" step="0.01" name="combustivel" value={formData.combustivel} onChange={handleChange}
                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-red-500 outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Pedágio</label>
                  <input 
                    type="number" step="0.01" name="pedagio" value={formData.pedagio} onChange={handleChange}
                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-red-500 outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Outras Desp.</label>
                  <input 
                    type="number" step="0.01" name="despesa" value={formData.despesa} onChange={handleChange}
                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-red-500 outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Adiantamento</label>
                  <input 
                    type="number" step="0.01" name="adiantamento" value={formData.adiantamento} onChange={handleChange}
                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-amber-500 outline-none transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Seção Observação */}
            <div className="md:col-span-2 space-y-4">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest border-b pb-1">Informações Adicionais</h3>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Observação</label>
                <textarea 
                  name="observacao" 
                  value={formData.observacao} 
                  onChange={handleChange}
                  rows={2}
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500 outline-none transition-all resize-none text-sm"
                  placeholder="Ex: Rota com muitos desvios..."
                />
              </div>
            </div>
          </div>

          <div className="bg-slate-900 rounded-xl p-6 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="text-center sm:text-left">
              <p className="text-slate-400 text-xs uppercase font-bold tracking-widest mb-1">Estimativa de Saldo Líquido</p>
              <p className={`text-3xl font-black ${currentSaldo >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                R$ {currentSaldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div className="flex gap-3">
              <button 
                type="button" onClick={onClose}
                className="px-6 py-3 rounded-lg font-bold text-slate-300 hover:text-white transition-colors border border-slate-700"
              >
                Cancelar
              </button>
              <button 
                type="submit"
                className="px-8 py-3 rounded-lg font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-900/40 transition-all flex items-center gap-2"
              >
                <i className="fas fa-save"></i> Salvar Registro
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TripForm;
