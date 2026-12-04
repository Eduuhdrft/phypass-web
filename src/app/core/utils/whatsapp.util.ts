import { WorkOrderResponse } from '../models/work-order.model';

function formatMoney(value: number | null | undefined): string {
  return (value ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatWhatsappDigits(phone: string | null | undefined): string {
  const digits = (phone ?? '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.length <= 11 && !digits.startsWith('55') ? `55${digits}` : digits;
}

export function openWhatsappMessage(phone: string | null | undefined, message: string): void {
  const digits = formatWhatsappDigits(phone);
  const encoded = encodeURIComponent(message);
  const url = digits ? `https://wa.me/${digits}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

export function buildQuoteWhatsappMessage(
  order: WorkOrderResponse,
  approvalUrl: string,
  validityHours: number,
): string {
  const lines: string[] = [
    `Olá *${order.customerName}*! Segue o orçamento da *OS #${order.number}* (${order.vehicleDescription} - ${order.vehiclePlate}):`,
    '',
  ];

  for (const item of order.items) {
    lines.push(`• ${item.description} (${item.quantity}x) — ${formatMoney(item.totalPrice)}`);
  }

  lines.push('');
  if ((order.discount ?? 0) > 0) {
    lines.push(`Desconto: -${formatMoney(order.discount)}`);
  }
  lines.push(`*Total: ${formatMoney(order.totalAmount)}*`);
  lines.push('');
  lines.push(`Para *aprovar ou recusar* com 1 clique (válido por ${validityHours}h), acesse:`);
  lines.push(approvalUrl);

  return lines.join('\n');
}

export function buildReceiptWhatsappMessage(order: WorkOrderResponse): string {
  const statusLabel = order.status === 'DELIVERED' ? 'Entregue' : 'Serviço concluído';
  const lines: string[] = [
    `*Comprovante de Serviço — OS #${order.number}*`,
    `Cliente: ${order.customerName}`,
    `Veículo: ${order.vehicleDescription} (${order.vehiclePlate})${order.mileage ? ` · ${order.mileage.toLocaleString('pt-BR')} km` : ''}`,
    `Status: *${statusLabel}*`,
    '',
    '*Itens realizados:*',
  ];

  for (const item of order.items) {
    lines.push(`• ${item.description} (${item.quantity}x) — ${formatMoney(item.totalPrice)}`);
  }

  lines.push('');
  if ((order.discount ?? 0) > 0) {
    lines.push(`Desconto: -${formatMoney(order.discount)}`);
  }
  lines.push(`*Valor Total: ${formatMoney(order.totalAmount)}*`);
  lines.push('');
  lines.push('Obrigado pela preferência!');

  return lines.join('\n');
}
