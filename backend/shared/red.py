def obtenerIp(request):
    return request.META.get("REMOTE_ADDR")
