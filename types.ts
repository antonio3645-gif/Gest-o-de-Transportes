
export interface TripEntry {
  id: string;
  placa: string;
  data: string;
  frete: number;
  peso: number;
  kmInicio: number;
  kmFinal: number;
  valorTonelada: number;
  comissao: number;
  combustivel: number;
  pedagio: number;
  despesa: number;
  adiantamento: number;
  saldo: number;
  observacao?: string;
  origem?: string;
  destino?: string;
}

export type TripEntryFormData = Omit<TripEntry, 'id' | 'saldo'>;

export interface DashboardStats {
  totalFrete: number;
  totalCombustivel: number;
  totalSaldo: number;
  totalKm: number;
  totalPeso: number;
  mediaConsumoKm: number;
}
