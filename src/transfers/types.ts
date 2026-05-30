export type CreateTransferArg = {
  sourceLocationId: string;
  destLocationId: string;
  notes?: string;
  items: Array<{ productId: string; qtyDispatched: number }>;
};

export type UpdateTransferArg = {
  notes?: string;
  items?: Array<{ productId: string; qtyDispatched: number }>;
};

export type ReceiveTransferArg = {
  items: Array<{ productId: string; qtyReceived: number }>;
};
