using System.Text.Json;
using QuickServe.MenuCatalog.Models;

namespace QuickServe.MenuCatalog.Data;

public sealed class MenuRepository(IWebHostEnvironment environment)
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web) { WriteIndented = true };
    private readonly SemaphoreSlim _gate = new(1, 1);
    private readonly string _filePath = Path.Combine(environment.ContentRootPath, "data", "menu-items.json");

    public async Task<IReadOnlyList<MenuItem>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        await _gate.WaitAsync(cancellationToken);
        try { return await ReadAsync(cancellationToken); }
        finally { _gate.Release(); }
    }

    public async Task<MenuItem> AddAsync(SaveMenuItemRequest request, CancellationToken cancellationToken = default)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            var items = await ReadAsync(cancellationToken);
            var item = new MenuItem(Guid.NewGuid(), request.Name.Trim(), request.Category.Trim(), request.Price, request.IsAvailable, DateTimeOffset.UtcNow);
            items.Add(item);
            await WriteAsync(items, cancellationToken);
            return item;
        }
        finally { _gate.Release(); }
    }

    public async Task<MenuItem?> UpdateAsync(Guid id, SaveMenuItemRequest request, CancellationToken cancellationToken = default)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            var items = await ReadAsync(cancellationToken);
            var index = items.FindIndex(item => item.Id == id);
            if (index < 0) return null;
            items[index] = items[index] with
            {
                Name = request.Name.Trim(), Category = request.Category.Trim(),
                Price = request.Price, IsAvailable = request.IsAvailable
            };
            await WriteAsync(items, cancellationToken);
            return items[index];
        }
        finally { _gate.Release(); }
    }

    public async Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken = default)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            var items = await ReadAsync(cancellationToken);
            if (items.RemoveAll(item => item.Id == id) == 0) return false;
            await WriteAsync(items, cancellationToken);
            return true;
        }
        finally { _gate.Release(); }
    }

    private async Task<List<MenuItem>> ReadAsync(CancellationToken cancellationToken)
    {
        if (!File.Exists(_filePath))
        {
            var seed = SeedItems();
            await WriteAsync(seed, cancellationToken);
            return seed;
        }

        await using var stream = File.OpenRead(_filePath);
        return await JsonSerializer.DeserializeAsync<List<MenuItem>>(stream, JsonOptions, cancellationToken) ?? [];
    }

    private async Task WriteAsync(List<MenuItem> items, CancellationToken cancellationToken)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(_filePath)!);
        var temporaryPath = _filePath + ".tmp";
        await using (var stream = File.Create(temporaryPath))
            await JsonSerializer.SerializeAsync(stream, items, JsonOptions, cancellationToken);
        File.Move(temporaryPath, _filePath, true);
    }

    private static List<MenuItem> SeedItems()
    {
        var now = DateTimeOffset.UtcNow;
        return
        [
            new(Guid.NewGuid(), "Classic Smash Burger", "Burgers", 149m, true, now),
            new(Guid.NewGuid(), "Double Cheese Stack", "Burgers", 219m, true, now),
            new(Guid.NewGuid(), "Crispy Chicken Sandwich", "Chicken", 179m, true, now),
            new(Guid.NewGuid(), "6-pc Chicken Bites", "Chicken", 129m, true, now),
            new(Guid.NewGuid(), "Loaded Fries", "Sides", 119m, true, now),
            new(Guid.NewGuid(), "Sea Salt Fries", "Sides", 69m, true, now),
            new(Guid.NewGuid(), "Vanilla Milkshake", "Drinks", 109m, true, now),
            new(Guid.NewGuid(), "Iced Tea", "Drinks", 59m, true, now)
        ];
    }
}
