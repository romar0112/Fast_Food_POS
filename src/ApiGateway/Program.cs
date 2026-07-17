using System.Net.Http.Headers;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddHttpClient();
builder.Services.AddHealthChecks();
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();
var menuService = builder.Configuration["Services:MenuCatalog"] ?? "http://localhost:5101";
var orderingService = builder.Configuration["Services:Ordering"] ?? "http://localhost:5102";

app.UseCors();
app.MapHealthChecks("/health");
app.Map("/api/menu/{**path}", context => ProxyAsync(context, menuService, "/menu"));
app.Map("/api/menu", context => ProxyAsync(context, menuService, "/menu"));
app.Map("/api/orders/{**path}", context => ProxyAsync(context, orderingService, "/orders"));
app.Map("/api/orders", context => ProxyAsync(context, orderingService, "/orders"));

app.Run();

static async Task ProxyAsync(HttpContext context, string serviceBaseUrl, string serviceRoot)
{
    var suffix = context.Request.Path.Value?.Split('/', 4).ElementAtOrDefault(3);
    var target = $"{serviceBaseUrl}{serviceRoot}{(string.IsNullOrEmpty(suffix) ? "" : "/" + suffix)}{context.Request.QueryString}";
    using var request = new HttpRequestMessage(new HttpMethod(context.Request.Method), target);

    if (context.Request.ContentLength > 0 || context.Request.Headers.ContainsKey("Transfer-Encoding"))
    {
        request.Content = new StreamContent(context.Request.Body);
        if (MediaTypeHeaderValue.TryParse(context.Request.ContentType, out var contentType))
            request.Content.Headers.ContentType = contentType;
    }

    var client = context.RequestServices.GetRequiredService<IHttpClientFactory>().CreateClient();
    using var response = await client.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, context.RequestAborted);
    context.Response.StatusCode = (int)response.StatusCode;
    if (response.Content.Headers.ContentType is not null)
        context.Response.ContentType = response.Content.Headers.ContentType.ToString();
    await response.Content.CopyToAsync(context.Response.Body, context.RequestAborted);
}
