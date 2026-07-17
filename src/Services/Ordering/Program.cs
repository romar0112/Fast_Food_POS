using QuickServe.Ordering.Data;
using QuickServe.Ordering.Models;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<OrderRepository>();
builder.Services.AddHealthChecks();

var app = builder.Build();

app.MapHealthChecks("/health");
app.MapGet("/orders", async (OrderRepository repository, CancellationToken cancellationToken) =>
    Results.Ok(await repository.GetAllAsync(cancellationToken)));

app.MapPost("/orders", async (CreateOrderRequest request, OrderRepository repository, CancellationToken cancellationToken) =>
{
    if (request.Items.Count == 0) return Results.BadRequest(new { message = "Add at least one item to the order." });
    if (request.Items.Any(item => item.Quantity <= 0 || item.UnitPrice <= 0))
        return Results.BadRequest(new { message = "Order items contain invalid quantities or prices." });
    var order = await repository.CreateAsync(request, cancellationToken);
    return Results.Created($"/orders/{order.Id}", order);
});

app.MapPatch("/orders/{id:guid}/status", async (Guid id, UpdateOrderStatusRequest request, OrderRepository repository, CancellationToken cancellationToken) =>
{
    var allowed = new[] { "Preparing", "Ready", "Completed", "Cancelled" };
    if (!allowed.Contains(request.Status)) return Results.BadRequest(new { message = "Invalid order status." });
    var order = await repository.UpdateStatusAsync(id, request.Status, cancellationToken);
    return order is null ? Results.NotFound() : Results.Ok(order);
});

app.Run();
