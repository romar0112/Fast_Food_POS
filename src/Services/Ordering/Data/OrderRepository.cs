using System.Text.Json;
using QuickServe.Ordering.Models;

namespace QuickServe.Ordering.Data;

public sealed class OrderRepository(IWebHostEnvironment environment)
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web) { WriteIndented = true };
    private readonly SemaphoreSlim _gate = new(1, 1);
    private readonly string _filePath = Path.Combine(environment.ContentRootPath, "data", "orders.json");

    public async Task<IReadOnlyList<Order>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        await _gate.WaitAsync(cancellationToken);
        try { return (await ReadAsync(cancellationToken)).OrderByDescending(order => order.CreatedAt).ToList(); }
        finally { _gate.Release(); }
    }

    public async Task<Order> CreateAsync(CreateOrderRequest request, CancellationToken cancellationToken = default)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            var orders = await ReadAsync(cancellationToken);
            var subtotal = request.Items.Sum(item => item.UnitPrice * item.Quantity);
            var tax = Math.Round(subtotal * 0.12m, 2);
            var order = new Order(
                Guid.NewGuid(), $"QS-{DateTime.UtcNow:yyMMdd}-{orders.Count + 1:000}",
                string.IsNullOrWhiteSpace(request.CustomerName) ? "Walk-in guest" : request.CustomerName.Trim(),
                request.FulfillmentType, "Preparing", request.Items, subtotal, tax, subtotal + tax, DateTimeOffset.UtcNow);
            orders.Add(order);
            await WriteAsync(orders, cancellationToken);
            return order;
        }
        finally { _gate.Release(); }
    }

    public async Task<Order?> UpdateStatusAsync(Guid id, string status, CancellationToken cancellationToken = default)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            var orders = await ReadAsync(cancellationToken);
            var index = orders.FindIndex(order => order.Id == id);
            if (index < 0) return null;
            orders[index] = orders[index] with { Status = status };
            await WriteAsync(orders, cancellationToken);
            return orders[index];
        }
        finally { _gate.Release(); }
    }

    private async Task<List<Order>> ReadAsync(CancellationToken cancellationToken)
    {
        if (!File.Exists(_filePath)) return [];
        await using var stream = File.OpenRead(_filePath);
        return await JsonSerializer.DeserializeAsync<List<Order>>(stream, JsonOptions, cancellationToken) ?? [];
    }

    private async Task WriteAsync(List<Order> orders, CancellationToken cancellationToken)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(_filePath)!);
        var temporaryPath = _filePath + ".tmp";
        await using (var stream = File.Create(temporaryPath))
            await JsonSerializer.SerializeAsync(stream, orders, JsonOptions, cancellationToken);
        File.Move(temporaryPath, _filePath, true);
    }
}
