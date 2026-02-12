
import React from 'react';
import { TripEntry } from '../types';

interface Props {
  trips: TripEntry[];
  onDelete: (id: string) => void;
}

const TripTable: React.FC<Props> = ({ trips, onDelete }) => {
  const formatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

  const handleWhatsAppShare = (trip: TripEntry) => {
    const kmRodados = trip.kmFinal - trip.kmInicio;
    
    const message = `*🚛 Trans Martins - Detalhes da Viagem*%0A` +
      `------------------------------------------%0A` +
      `📅 *Data:* ${new Date(trip.data).toLocaleDateString('pt-BR')}%0A` +
      `🚚 *Placa:* ${trip.placa}%0A` +
      `${trip.origem ? `📍 *Origem:* ${trip.origem}%0A` : ''}` +
      `${trip.destino ? `🏁 *Destino:* ${trip.destino}%0A` : ''}` +
      `------------------------------------------%0A` +
      `💰 *RESUMO FINANCEIRO*%0A` +
      `⚖️ *Peso:* ${trip.peso} ton%0A` +
      `🏷️ *Vlr/Ton:* ${formatter.format(trip.valorTonelada)}%0A` +
      `💵 *Frete Bruto:* ${formatter.format(trip.frete)}%0A` +
      `------------------------------------------%0A` +
      `📉 *DESPESAS / DEDUÇÕES*%0A` +
      `👤 *Comissão:* ${formatter.format(trip.comissao)}%0A` +
      `⛽ *Combustível:* ${formatter.format(trip.combustivel)}%0A` +
      `🛣️ *Pedágio:* ${formatter.format(trip.pedagio)}%0A` +
      `🛠️ *Outras Desp.:* ${formatter.format(trip.despesa)}%0A` +
      `💸 *Adiantamento:* ${formatter.format(trip.adiantamento)}%0A` +
      `------------------------------------------%0A` +
      `🏁 *KM Rodados:* ${kmRodados} km%0A` +
      `✅ *SALDO LÍQUIDO:* *${formatter.format(trip.saldo)}*%0A` +
      `------------------------------------------%0A` +
      `${trip.observacao ? `📝 *Obs:* ${trip.observacao}` : ''}`;

    window.open(`https://wa.me/?text=${message}`, '_blank');
  };

  if (trips.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
        <div className="bg-slate-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
          <i className="fas fa-folder-open text-slate-400 text-2xl"></i>
        </div>
        <h3 className="text-slate-900 font-semibold mb-1">Nenhuma viagem registrada</h3>
        <p className="text-slate-500 text-sm">Comece adicionando sua primeira viagem através do botão superior.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Data / Placa</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Frete</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Combustível</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Saldo</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {trips.map((trip) => (
              <tr key={trip.id} className="hover:bg-slate-50 transition-colors group">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">{trip.placa}</span>
                    {(trip.observacao || trip.origem) && (
                      <i className="fas fa-info-circle text-blue-500 text-[10px]" title={trip.observacao}></i>
                    )}
                  </div>
                  <div className="text-xs text-slate-500">{new Date(trip.data).toLocaleDateString('pt-BR')}</div>
                  {trip.origem && trip.destino && (
                    <div className="text-[10px] text-emerald-600 mt-1 font-medium">
                      {trip.origem} → {trip.destino}
                    </div>
                  )}
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="text-sm font-medium text-slate-700">{formatter.format(trip.frete)}</div>
                  <div className="text-[10px] text-slate-400">{trip.peso}t • {formatter.format(trip.valorTonelada)}/t</div>
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="text-sm text-red-600 font-medium">{formatter.format(trip.combustivel)}</div>
                  <div className="text-[10px] text-slate-400">{trip.kmFinal - trip.kmInicio} KM rodados</div>
                </td>
                <td className="px-6 py-4 text-right">
                  <div className={`text-sm font-bold ${trip.saldo >= 0 ? 'text-green-600' : 'text-red-700'}`}>
                    {formatter.format(trip.saldo)}
                  </div>
                </td>
                <td className="px-6 py-4 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <button 
                      onClick={() => handleWhatsAppShare(trip)}
                      className="text-emerald-500 hover:text-emerald-700 transition-colors p-2"
                      title="Compartilhar via WhatsApp"
                    >
                      <i className="fab fa-whatsapp text-lg"></i>
                    </button>
                    <button 
                      onClick={() => onDelete(trip.id)}
                      className="text-slate-300 hover:text-red-600 transition-colors p-2"
                      title="Excluir"
                    >
                      <i className="fas fa-trash-alt"></i>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TripTable;
