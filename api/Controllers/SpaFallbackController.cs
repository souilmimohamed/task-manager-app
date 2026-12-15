using Microsoft.AspNetCore.Mvc;

namespace TaskManager.Api.Controllers;

[ApiExplorerSettings(IgnoreApi = true)]
[Route("{*path:nonfile}")]
public sealed class SpaFallbackController(IWebHostEnvironment environment) : ControllerBase
{
    [HttpGet]
    public IActionResult Get(string? path)
    {
        if (path is not null &&
            (path.Equals("api", StringComparison.OrdinalIgnoreCase) ||
             path.StartsWith("api/", StringComparison.OrdinalIgnoreCase)))
        {
            return NotFound();
        }

        var indexFile = environment.WebRootFileProvider.GetFileInfo("index.html");
        return indexFile.Exists
            ? File(indexFile.CreateReadStream(), "text/html")
            : NotFound();
    }
}
