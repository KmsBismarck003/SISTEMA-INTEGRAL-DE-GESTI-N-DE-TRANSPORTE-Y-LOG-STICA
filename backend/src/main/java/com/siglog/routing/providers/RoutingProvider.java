package com.siglog.routing.providers;

import com.siglog.routing.domain.RouteAlternative;
import java.util.List;
import java.util.Map;

public interface RoutingProvider {
    Map<String, Object> geocode(String address);
    
    List<RouteAlternative> calculateAlternatives(
            double originLat, double originLng, 
            double destLat, double destLng,
            String originName, String destName);
}
