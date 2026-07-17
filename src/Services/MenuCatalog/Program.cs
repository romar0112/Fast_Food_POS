using QuickServe.MenuCatalog.Data;
using QuickServe.MenuCatalog.Models;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<MenuRepository>();
builder.Services.AddHealthChecks();

var app = builder.Build();

app.MapHealthChecks("/health");
app.MapGet("/menu", async (MenuRepository repository, CancellationToken cancellationToken) =>
    Results.Ok(await repository.GetAllAsync(cancellationToken)));

app.MapPost("/menu", async (SaveMenuItemRequest request, MenuRepository repository, CancellationToken cancellationToken) =>
{
    var error = Validate(request);
    return error is not null
        ? Results.BadRequest(new { message = error })
        : Results.Created("/menu", await repository.AddAsync(request, cancellationToken));
});

app.MapPut("/menu/{id:guid}", async (Guid id, SaveMenuItemRequest request, MenuRepository repository, CancellationToken cancellationToken) =>
{
    var error = Validate(request);
    if (error is not null) return Results.BadRequest(new { message = error });
    var item = await repository.UpdateAsync(id, request, cancellationToken);
    return item is null ? Results.NotFound() : Results.Ok(item);
});

app.MapDelete("/menu/{id:guid}", async (Guid id, MenuRepository repository, CancellationToken cancellationToken) =>
    await repository.DeleteAsync(id, cancellationToken) ? Results.NoContent() : Results.NotFound());

app.Run();

static string? Validate(SaveMenuItemRequest request)
{
    if (string.IsNullOrWhiteSpace(request.Name)) return "Item name is required.";
    if (string.IsNullOrWhiteSpace(request.Category)) return "Category is required.";
    if (request.Price <= 0) return "Price must be greater than zero.";
    return null;
}
