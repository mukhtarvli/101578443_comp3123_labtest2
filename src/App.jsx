import { useEffect, useState } from 'react'
import { fromFetch } from 'rxjs/fetch'
import { map, switchMap } from 'rxjs'
import './App.css'

const weatherCodes = [
  [[0], 'Clear sky', '☀️'],
  [[1, 2], 'Partly clear', '🌤️'],
  [[3], 'Overcast', '☁️'],
  [[45, 48], 'Fog', '🌫️'],
  [[51, 53, 55, 56, 57], 'Drizzle', '🌦️'],
  [[61, 63, 65, 66, 67, 80, 81, 82], 'Rain', '🌧️'],
  [[71, 73, 75, 77, 85, 86], 'Snow', '🌨️'],
  [[95, 96, 99], 'Thunderstorm', '⛈️'],
]

function readJson(url) {
  return fromFetch(url, {
    selector: async (response) => {
      if (!response.ok) throw new Error(`Weather service error (${response.status}).`)
      return response.json()
    },
  })
}

function WeatherCard({ place, current, units }) {
  const match = weatherCodes.find(([codes]) => codes.includes(current.weather_code))
  const condition = match?.[1] ?? 'Unknown condition'
  const icon = current.weather_code === 0 && !current.is_day ? '🌙' : match?.[2] ?? '🌡️'

  return (
    <section className="weather-card">
      <h2>{[place.name, place.admin1, place.country].filter(Boolean).join(', ')}</h2>
      <p className="temperature">
        <span aria-hidden="true">{icon}</span>{' '}
        {current.temperature_2m}{units.temperature_2m}
      </p>
      <p>{condition}</p>
      <dl>
        <dt>Feels like</dt>
        <dd>{current.apparent_temperature}{units.apparent_temperature}</dd>
        <dt>Humidity</dt>
        <dd>{current.relative_humidity_2m}{units.relative_humidity_2m}</dd>
        <dt>Wind</dt>
        <dd>{current.wind_speed_10m} {units.wind_speed_10m}</dd>
      </dl>
    </section>
  )
}

export default function App() {
  const [city, setCity] = useState('Toronto')
  const [search, setSearch] = useState({ name: 'Toronto' })
  const [weather, setWeather] = useState(null)
  const [message, setMessage] = useState('Loading weather…')

  useEffect(() => {
    setWeather(null)
    setMessage('Loading weather…')

    const locationUrl = new URL('https://geocoding-api.open-meteo.com/v1/search')
    locationUrl.search = new URLSearchParams({ name: search.name, count: '1' })

    const subscription = readJson(locationUrl).pipe(
      switchMap((data) => {
        const place = data.results?.[0]
        if (!place) throw new Error('City not found. Try another name.')

        const url = new URL('https://api.open-meteo.com/v1/forecast')
        url.search = new URLSearchParams({
          latitude: place.latitude,
          longitude: place.longitude,
          current: 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day',
        })

        return readJson(url).pipe(
          map((result) => ({ place, current: result.current, units: result.current_units }))
        )
      })
    ).subscribe({
      next: (result) => {
        setWeather(result)
        setMessage('')
      },
      error: (error) => setMessage(error.message),
    })

    return () => subscription.unsubscribe()
  }, [search])

  function handleSearch(event) {
    event.preventDefault()
    const name = city.trim()
    if (name) setSearch({ name })
  }

  return (
    <main>
      <h1>Weather Search</h1>
      <form onSubmit={handleSearch}>
        <label htmlFor="city">City name</label>
        <div className="search-row">
          <input id="city" type="search" value={city}
            onChange={(event) => setCity(event.target.value)} required />
          <button type="submit" disabled={!city.trim()}>Search</button>
        </div>
      </form>
      <div aria-live="polite">
        {message && <p>{message}</p>}
        {weather && <WeatherCard {...weather} />}
      </div>
      <footer>Weather data from <a href="https://open-meteo.com/">Open-Meteo</a></footer>
    </main>
  )
}