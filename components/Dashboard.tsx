
import React, { useMemo } from 'react';
import { TripEntry } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface Props {
  trips: TripEntry[];
}

const Dashboard: React.FC<Props> = ({ trips }) => {
  const stats = useMemo(() => {
    const totalFrete = trips.reduce((acc, t) => acc + t.frete, 0);
    const totalCombustivel = trips.reduce((acc, t) => acc + t.combustivel, 0);
    const totalSaldo = trips.reduce((acc, t) => acc + t.saldo, 0);
    const totalPeso = trips.reduce((acc, t) => acc + t.peso, 0);
    const totalKm = trips.reduce((acc, t) => acc + (t.kmFinal - t.kmInicio), 0);

    return {
      totalFrete,
      totalCombustivel,
      totalSaldo,
      totalKm,
      totalPeso,
      mediaConsumo: totalKm > 0 ? (totalKm / (totalCombustivel / 5.5)).toFixed(2) : '0' // Mock price 5.5
    };
  }, [trips]);

  const chartData = useMemo(() => {
    // Group by plate
    const groups: Record<string, number> = {};
    trips.forEach(t => {
      groups[t.placa] = (groups[t.placa] || 0) + t.saldo;
    });
    return Object.entries(groups).map(([name, value]) => ({ name, value })).slice(0, 5);
  }, [trips]);

  const formatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">Total de Fretes</p>
          <p className="text-2xl font-bold text-slate-900">{formatter.format(stats.totalFrete)}</p>
          <div className="mt-2 text-xs text-green-600 font-medium flex items-center gap-1">
            <i className="fas fa-arrow-up"></i> Receita Bruta
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">Custo Combustível</p>
          <p className="text-2xl font-bold text-red-600">{formatter.format(stats.totalCombustivel)}</p>
          <div className="mt-2 text-xs text-red-500 font-medium flex items-center gap-1">
            <i className="fas fa-gas-pump"></i> Principal Despesa
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">Saldo Líquido</p>
          <p className="text-2xl font-bold text-emerald-600">{formatter.format(stats.totalSaldo)}</p>
          <div className="mt-2 text-xs text-emerald-500 font-medium flex items-center gap-1">
            <i className="fas fa-wallet"></i> Em Caixa
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">Km Rodados</p>
          <p className="text-2xl font-bold text-slate-900">{stats.totalKm.toLocaleString()} KM</p>
          <div className="mt-2 text-xs text-slate-500 font-medium flex items-center gap-1">
            <i className="fas fa-road"></i> Distância Total
          </div>
        </div>
      </div>

      {trips.length > 0 && (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h3 className="text-slate-800 font-bold mb-6 flex items-center gap-2">
            <i className="fas fa-chart-bar text-emerald-600"></i> Lucratividade por Placa (Top 5)
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                <Tooltip 
                  cursor={{fill: '#f8fafc'}}
                  contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={['#10b981', '#059669', '#047857', '#065f46', '#064e3b'][index % 5]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
