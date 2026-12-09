// Inside AddStudentForm or a new Location component 

  

import * as Location from "expo-location"; 

import { useState } from "react"; 

import { Button, Text } from "react-native"; 

  

export default function LocationField() { 

  const [city, setCity] = useState<string | null>(null); 

  const [loading, setLoading] = useState(false); 

  

  const fetchLocation = async () => { 

    setLoading(true); 

    const { status } = await Location.requestForegroundPermissionsAsync(); 

    if (status !== "granted") { 

      setCity("Permission denied"); 

      setLoading(false); 

      return; 

    } 

    const loc = await Location.getCurrentPositionAsync({ 

      accuracy: Location.Accuracy.Balanced, 

    }); 

    const results = await Location.reverseGeocodeAsync({ 

      latitude: loc.coords.latitude, 

      longitude: loc.coords.longitude, 

    }); 

    setCity(results[0]?.city ?? "Unknown"); 

    setLoading(false); 

  }; 

  

  return ( 

    <> 

      <Button 

        title={loading ? "Fetching..." : "Use My Location"} 

        onPress={fetchLocation} 

        disabled={loading} 

      /> 

      {city && <Text>Detected city: {city}</Text>} 

    </> 

  ); 

}