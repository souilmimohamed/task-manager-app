using System.Text.RegularExpressions;

namespace TaskManager.Api.Services;

public static partial class ResourceIdGenerator
{
    public static string FromName(string name)
    {
        var id = NonAlphaNumeric().Replace(name.Trim().ToLowerInvariant(), "-").Trim('-');
        if (id.Length > 32) id = id[..32].TrimEnd('-');
        return id.Length == 0 ? Guid.NewGuid().ToString("N") : id;
    }

    [GeneratedRegex("[^a-z0-9]+")]
    private static partial Regex NonAlphaNumeric();
}
