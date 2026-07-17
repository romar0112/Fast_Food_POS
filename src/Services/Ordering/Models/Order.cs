namespace QuickServe.Ordering.Models;

public sealed record OrderLine(Guid MenuItemId, string Name, decimal UnitPrice, int Quantity)
{
    public decimal Total => UnitPrice * Quantity;
}

public sealed record Order(
    Guid Id,
    string Number,
    string CustomerName,
    string FulfillmentType,
    string Status,
    IReadOnlyList<OrderLine> Items,
    decimal Subtotal,
    decimal Tax,
    decimal Total,
    DateTimeOffset CreatedAt);

public sealed record CreateOrderRequest(string? CustomerName, string FulfillmentType, IReadOnlyList<OrderLine> Items);
public sealed record UpdateOrderStatusRequest(string Status);
