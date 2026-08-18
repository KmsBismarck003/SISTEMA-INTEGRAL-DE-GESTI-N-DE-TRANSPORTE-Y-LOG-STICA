package com.siglog.routing.optimization;

import com.siglog.routing.domain.RouteAlternative;
import com.siglog.domain.Vehicle;

import java.util.List;

public interface RouteScoringAlgorithm {
    void scoreAlternatives(List<RouteAlternative> alternatives, Vehicle vehicle);
}
