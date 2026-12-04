package expo.modules.ridereader

import android.content.Context
import org.json.JSONObject

object ConfigCache {
  data class Config(val vehicle: VehicleCosts, val rules: Map<String, Rules>)

  private fun prefs(c: Context) = c.getSharedPreferences("ride_reader", Context.MODE_PRIVATE)

  fun save(c: Context, json: String?) {
    prefs(c).edit().apply { if (json == null) remove("config") else putString("config", json) }.apply()
  }

  fun load(c: Context): Config? {
    val raw = prefs(c).getString("config", null) ?: return null
    val o = JSONObject(raw)
    val v = o.getJSONObject("vehicle")
    val rules = o.getJSONObject("rules")
    return Config(
      VehicleCosts(
        fuelPrice = v.getDouble("fuelPrice"),
        kmPerLiter = v.getDouble("kmPerLiter"),
        maintenancePerKm = v.optDouble("maintenancePerKm", 0.0),
        depreciationPerKm = v.optDouble("depreciationPerKm", 0.0),
        rentalPerKm = v.optDouble("rentalPerKm", 0.0),
      ),
      rules.keys().asSequence()
        .filter { !rules.isNull(it) }
        .associateWith { parseRules(rules.getJSONObject(it)) },
    )
  }

  private fun parseRules(r: JSONObject) = Rules(
    minPerKm = r.getDouble("minPerKm"),
    minPerHour = r.getDouble("minPerHour"),
    minProfit = r.getDouble("minProfit"),
    maxPickupKm = r.getDouble("maxPickupKm"),
    maxPickupMin = r.getDouble("maxPickupMin"),
    minRating = if (r.has("minRating") && !r.isNull("minRating")) r.getDouble("minRating") else null,
    yellowTolerance = r.getDouble("yellowTolerance"),
    avoidDestinations = r.optJSONArray("avoidDestinations")
      ?.let { a -> (0 until a.length()).map { a.getString(it) } }
      ?: emptyList(),
  )

  fun parseOffer(o: JSONObject) = Offer(
    platform = o.getString("platform"),
    price = o.getDouble("price"),
    pickupKm = o.getDouble("pickupKm"),
    pickupMin = o.getDouble("pickupMin"),
    tripKm = o.getDouble("tripKm"),
    tripMin = o.getDouble("tripMin"),
    passengerRating = if (o.has("passengerRating")) o.getDouble("passengerRating") else null,
    destinationText = if (o.has("destinationText")) o.getString("destinationText") else null,
  )
}
