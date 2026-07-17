namespace QuickServe.MenuCatalog.Models;

public sealed record MenuItem(
    Guid Id,
    string Name,
    string Category,
    decimal Price,
    bool IsAvailable,
    DateTimeOffset CreatedAt);

public sealed record SaveMenuItemRequest(
    string Name,
    string Category,
    decimal Price,
    bool IsAvailable = true);
