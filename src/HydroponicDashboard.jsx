// Save as: HydroponicDashboard.jsx
// To run: Create React app or framework of choice, then include this component.

// Usage of libraries:
// - React + hooks
// - MUI (Material UI) for UI components and responsive layout
// - Recharts for charts
// - mqtt for MQTT communication over WebSocket

import React, { useState, useEffect, useRef } from "react";
import {
  CssBaseline,
  Box,
  Typography,
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  AppBar,
  Toolbar,
  IconButton,
  Switch,
  Slider,
  useTheme,
  useMediaQuery,
  Divider,
  Tooltip,
} from "@mui/material";
import {
  Dashboard as DashboardIcon,
  Settings as SettingsIcon,
  BarChart as BarChartIcon,
  Dehaze as MenuIcon,
  Water as WaterIcon,
  WbSunny as LightIcon,
  Thermostat as TempIcon,
  Opacity as HumidityIcon,
  DeviceHub as FlowIcon,
  Science as NutrientIcon,
  PowerSettingsNew as PowerIcon,
} from "@mui/icons-material";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as ReTooltip, Legend, ResponsiveContainer } from "recharts";
import mqtt from "mqtt";

const drawerWidth = 280;

const themeColors = {
  primaryGreen: "#2E7D32", // MUI green[800]
  primaryBlue: "#1565C0", // MUI blue[800]
  backgroundWhite: "#FFF",
  lightGray: "#F5F5F5",
};

const navItems = [
  { id: "dashboard", title: "Dashboard", icon: <DashboardIcon /> },
  { id: "settings", title: "Settings", icon: <SettingsIcon /> },
  { id: "analytics", title: "Analytics", icon: <BarChartIcon /> },
];

// Helper icons by parameter
const paramIcons = {
  ph: <ScienceIcon fontSize="small" />,
  temperature: <TempIcon fontSize="small" />,
  humidity: <HumidityIcon fontSize="small" />,
  waterFlow: <FlowIcon fontSize="small" />,
  lightIntensity: <LightIcon fontSize="small" />,
  nutrientMix: <NutrientIcon fontSize="small" />,
};

function ScienceIcon(props) {
  return <svg viewBox="0 0 24 24" {...props} fill={themeColors.primaryGreen}><path d="M19.03 8.03C18.1 6.9 16.52 6 15 6c-1.84 0-3.45 1.1-4.18 2.75L5 18h14l-1.97-9.97zM15 18c-1.07 0-2.06-.59-2.58-1.5H16c-.52.91-1.51 1.5-2.58 1.5z"/></svg>;
}

// MQTT topic names for parameters (example)
const TOPIC_BASE = "hydroponic/";
const topics = {
  ph: `${TOPIC_BASE}ph`,
  temperature: `${TOPIC_BASE}temperature`,
  humidity: `${TOPIC_BASE}humidity`,
  waterFlow: `${TOPIC_BASE}waterFlow`,
  lightIntensity: `${TOPIC_BASE}lightIntensity`,
  nutrientMix: `${TOPIC_BASE}nutrientMix`,
  control: `${TOPIC_BASE}control`, // for control commands
};

// Initial states for parameters
const initialSensorData = {
  ph: 6.5,
  temperature: 24,
  humidity: 60,
  waterFlow: 120,
  lightIntensity: 250,
  nutrientMix: 75,
};

const HydroponicDashboard = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectedNav, setSelectedNav] = useState("dashboard");
  const [sensorData, setSensorData] = useState(initialSensorData);
  const [controlState, setControlState] = useState({
    pumpOn: true,
    lightOn: true,
  });
  const [controlValues, setControlValues] = useState({
    ph: 6.5,
    temperature: 24,
    humidity: 60,
    waterFlow: 120,
    lightIntensity: 250,
    nutrientMix: 75,
  });
  // Store recent sensor readings for charts as array of points {timestamp, value}
  const [sensorHistory, setSensorHistory] = useState({
    ph: [],
    temperature: [],
    humidity: [],
    waterFlow: [],
    lightIntensity: [],
    nutrientMix: [],
  });

  // MQTT client ref to keep persistent client without recreating on re-renders
  const mqttClient = useRef(null);

  // Connect to MQTT broker (use a public broker or your mqtt server)
  useEffect(() => {
    // Use a broker that supports WebSocket, e.g. test.mosquitto.org
    const client = mqtt.connect("wss://test.mosquitto.org:8081");

    client.on("connect", () => {
      console.log("Connected to MQTT broker via WebSocket");
      Object.values(topics).forEach((topic) => {
        if (topic !== topics.control) client.subscribe(topic, { qos: 0 }, err => {
          if (err) console.error("Failed to subscribe:", topic, err);
        });
      });
    });

    client.on("message", (topic, message) => {
      try {
        const qualityLimit = 100; // Max history points

        let val = message.toString();
        // Convert to number if param
        const parsedVal = parseFloat(val);
        // Update sensor data if topic matches
        switch (topic) {
          case topics.ph:
            if (!isNaN(parsedVal)) {
              setSensorData((prev) => ({ ...prev, ph: parsedVal }));
              setSensorHistory((prev) => {
                const newHist = [...prev.ph];
                newHist.push({ time: new Date().toLocaleTimeString(), value: parsedVal });
                if (newHist.length > qualityLimit) newHist.shift();
                return { ...prev, ph: newHist };
              });
            }
            break;
          case topics.temperature:
            if (!isNaN(parsedVal)) {
              setSensorData((prev) => ({ ...prev, temperature: parsedVal }));
              setSensorHistory((prev) => {
                const newHist = [...prev.temperature];
                newHist.push({ time: new Date().toLocaleTimeString(), value: parsedVal });
                if (newHist.length > qualityLimit) newHist.shift();
                return { ...prev, temperature: newHist };
              });
            }
            break;
          case topics.humidity:
            if (!isNaN(parsedVal)) {
              setSensorData((prev) => ({ ...prev, humidity: parsedVal }));
              setSensorHistory((prev) => {
                const newHist = [...prev.humidity];
                newHist.push({ time: new Date().toLocaleTimeString(), value: parsedVal });
                if (newHist.length > qualityLimit) newHist.shift();
                return { ...prev, humidity: newHist };
              });
            }
            break;
          case topics.waterFlow:
            if (!isNaN(parsedVal)) {
              setSensorData((prev) => ({ ...prev, waterFlow: parsedVal }));
              setSensorHistory((prev) => {
                const newHist = [...prev.waterFlow];
                newHist.push({ time: new Date().toLocaleTimeString(), value: parsedVal });
                if (newHist.length > qualityLimit) newHist.shift();
                return { ...prev, waterFlow: newHist };
              });
            }
            break;
          case topics.lightIntensity:
            if (!isNaN(parsedVal)) {
              setSensorData((prev) => ({ ...prev, lightIntensity: parsedVal }));
              setSensorHistory((prev) => {
                const newHist = [...prev.lightIntensity];
                newHist.push({ time: new Date().toLocaleTimeString(), value: parsedVal });
                if (newHist.length > qualityLimit) newHist.shift();
                return { ...prev, lightIntensity: newHist };
              });
            }
            break;
          case topics.nutrientMix:
            if (!isNaN(parsedVal)) {
              setSensorData((prev) => ({ ...prev, nutrientMix: parsedVal }));
              setSensorHistory((prev) => {
                const newHist = [...prev.nutrientMix];
                newHist.push({ time: new Date().toLocaleTimeString(), value: parsedVal });
                if (newHist.length > qualityLimit) newHist.shift();
                return { ...prev, nutrientMix: newHist };
              });
            }
            break;
          default:
          // Ignore other topics
        }
      } catch (e) {
        console.error("Error parsing MQTT message", e);
      }
    });

    client.on("error", (err) => {
      console.error("MQTT Client Error:", err);
      client.end();
    });

    mqttClient.current = client;

    return () => {
      if (mqttClient.current) {
        mqttClient.current.end();
      }
    };
  }, []);

  // Publish controls changes to MQTT
  const publishControl = (key, val) => {
    if (!mqttClient.current || !mqttClient.current.connected) return;
    // Publish JSON with key and value
    const payload = JSON.stringify({ control: key, value: val });
    mqttClient.current.publish(topics.control, payload);
  };

  // Handlers for toggles
  const handleToggle = (key) => (event) => {
    const newVal = event.target.checked;
    setControlState((prev) => {
      const updated = { ...prev, [key]: newVal };
      publishControl(key, newVal);
      return updated;
    });
  };

  // Handlers for sliders (control inputs)
  const handleSliderChange = (key) => (event, val) => {
    setControlValues((prev) => ({ ...prev, [key]: val }));
  };

  const handleSliderChangeCommitted = (key) => (event, val) => {
    publishControl(key, val);
  };

  // Sidebar navigation drawer
  const drawer = (
    <Box
      sx={{
        backgroundColor: themeColors.primaryGreen,
        color: themeColors.backgroundWhite,
        height: "100%",
        display: "flex",
        flexDirection: "column",
      }}
      role="presentation"
    >
      <Box sx={{ p: 3, textAlign: "center", fontWeight: "bold", fontSize: 24, letterSpacing: 2 }}>
        EcoFarm
      </Box>
      <Divider sx={{ backgroundColor: "rgba(255,255,255,0.3)" }} />
      <List sx={{ flexGrow: 1 }}>
        {navItems.map((item) => (
          <ListItem
            button
            key={item.id}
            selected={selectedNav === item.id}
            onClick={() => setSelectedNav(item.id)}
            sx={{
              "&.Mui-selected": {
                backgroundColor: themeColors.primaryBlue,
                "&:hover": { backgroundColor: themeColors.primaryBlue },
              },
              "&:hover": {
                backgroundColor: "rgba(255,255,255,0.15)",
              },
            }}
          >
            <ListItemIcon sx={{ color: themeColors.backgroundWhite }}>{item.icon}</ListItemIcon>
            <ListItemText primary={item.title} />
          </ListItem>
        ))}
      </List>
      <Box sx={{ p: 2, fontSize: 12, opacity: 0.6, textAlign: "center" }}>
        © 2024 EcoFarm IoT
      </Box>
    </Box>
  );

  // Sensors display cards
  function SensorCard({ title, icon, unit, value, min, max, step, slider, controlKey }) {
    return (
      <Box
        sx={{
          backgroundColor: themeColors.backgroundWhite,
          borderRadius: 2,
          boxShadow: 3,
          p: 2,
          minWidth: 250,
          maxWidth: 320,
          flexGrow: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          marginBottom: 2,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", mb: 1 }}>
          <Box sx={{ color: themeColors.primaryGreen, mr: 1, fontSize: 26 }}>{icon}</Box>
          <Typography fontWeight={600} fontSize={18} color={themeColors.primaryBlue}>
            {title}
          </Typography>
        </Box>
        <Typography variant="h4" fontWeight={700} sx={{ mb: 1 }}>
          {value} {unit}
        </Typography>
        {slider && controlKey && (
          <>
            <Slider
              aria-label={`${title} control slider`}
              value={controlValues[controlKey]}
              min={min}
              max={max}
              step={step}
              onChange={handleSliderChange(controlKey)}
              onChangeCommitted={handleSliderChangeCommitted(controlKey)}
              sx={{
                color: themeColors.primaryGreen,
                mt: 1,
              }}
            />
            <Typography variant="caption" sx={{ color: "text.secondary", mt: 0.5 }}>
              Adjust desired {title.toLowerCase()}
            </Typography>
          </>
        )}
      </Box>
    );
  }

  // Toggle switch card for pump/light
  function ToggleCard({ title, icon, checked, onChange }) {
    return (
      <Box
        sx={{
          backgroundColor: themeColors.backgroundWhite,
          borderRadius: 2,
          boxShadow: 3,
          p: 2,
          minWidth: 250,
          maxWidth: 320,
          flexGrow: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 2,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center" }}>
          <Box sx={{ color: themeColors.primaryGreen, mr: 1, fontSize: 26 }}>{icon}</Box>
          <Typography fontWeight={600} fontSize={18} color={themeColors.primaryBlue}>
            {title}
          </Typography>
        </Box>
        <Switch
          checked={checked}
          onChange={onChange}
          sx={{
            "& .MuiSwitch-switchBase.Mui-checked": {
              color: themeColors.primaryGreen,
            },
            "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
              backgroundColor: themeColors.primaryGreen,
            },
          }}
        />
      </Box>
    );
  }

  function SensorChart({ data, dataKey, color, title, unit }) {
    return (
      <Box
        sx={{
          backgroundColor: themeColors.backgroundWhite,
          borderRadius: 2,
          boxShadow: 3,
          p: 2,
          height: 280,
          flexGrow: 1,
          marginBottom: 2,
        }}
      >
        <Typography fontWeight={600} fontSize={18} color={themeColors.primaryBlue} sx={{ mb: 1 }}>
          {title} History
        </Typography>
        {data.length === 0 ? (
          <Typography color="text.secondary">No data available</Typography>
        ) : (
          <ResponsiveContainer width="100%" height="85%">
            <LineChart data={data}>
              <CartesianGrid stroke="#e0e0e0" strokeDasharray="3 3" />
              <XAxis dataKey="time" tick={{ fontSize: 11 }} />
              <YAxis
                domain={["auto", "auto"]}
                tick={{ fontSize: 11 }}
                unit={unit}
                allowDecimals={false}
                width={50}
              />
              <ReTooltip />
              <Legend />
              <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </Box>
    );
  }

  // Main dashboard content
  function DashboardView() {
    return (
      <Box
        sx={{
          padding: 3,
          display: "flex",
          flexDirection: "column",
          gap: 2,
          minHeight: "100vh",
          backgroundColor: themeColors.lightGray,
        }}
      >
        <Typography variant="h4" fontWeight={700} color={themeColors.primaryGreen} mb={2}>
          Hydroponic System Dashboard
        </Typography>

        {/* Controls */}
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            gap: 2,
            justifyContent: "space-between",
          }}
        >
          <SensorCard
            title="pH Level"
            icon={<ScienceIcon fontSize="large" />}
            value={sensorData.ph.toFixed(2)}
            unit=""
            min={5}
            max={8}
            step={0.01}
            slider
            controlKey="ph"
          />
          <SensorCard
            title="Temperature"
            icon={<TempIcon fontSize="large" />}
            value={sensorData.temperature.toFixed(1)}
            unit="°C"
            min={15}
            max={35}
            step={0.1}
            slider
            controlKey="temperature"
          />
          <SensorCard
            title="Humidity"
            icon={<HumidityIcon fontSize="large" />}
            value={sensorData.humidity.toFixed(0)}
            unit="%"
            min={30}
            max={90}
            step={1}
            slider
            controlKey="humidity"
          />
          <SensorCard
            title="Water Flow"
            icon={<FlowIcon fontSize="large" />}
            value={sensorData.waterFlow.toFixed(0)}
            unit="L/min"
            min={50}
            max={300}
            step={1}
            slider
            controlKey="waterFlow"
          />
          <SensorCard
            title="Light Intensity"
            icon={<LightIcon fontSize="large" />}
            value={sensorData.lightIntensity.toFixed(0)}
            unit="lx"
            min={0}
            max={1000}
            step={10}
            slider
            controlKey="lightIntensity"
          />
          <SensorCard
            title="Nutrient Mix"
            icon={<NutrientIcon fontSize="large" />}
            value={sensorData.nutrientMix.toFixed(0)}
            unit="%"
            min={0}
            max={100}
            step={1}
            slider
            controlKey="nutrientMix"
          />
          <ToggleCard title="Pump" icon={<PowerIcon />} checked={controlState.pumpOn} onChange={handleToggle("pumpOn")} />
          <ToggleCard title="Light" icon={<LightIcon />} checked={controlState.lightOn} onChange={handleToggle("lightOn")} />
        </Box>

        {/* Charts */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: isMobile ? "1fr" : "repeat(2, 1fr)",
            gap: 3,
          }}
        >
          <SensorChart
            data={sensorHistory.ph}
            dataKey="ph"
            color={themeColors.primaryGreen}
            title="pH Level"
          />
          <SensorChart
            data={sensorHistory.temperature}
            dataKey="temperature"
            color={themeColors.primaryBlue}
            title="Temperature (°C)"
          />
          <SensorChart
            data={sensorHistory.humidity}
            dataKey="humidity"
            color="#43a047" // Green shade
            title="Humidity (%)"
          />
          <SensorChart
            data={sensorHistory.waterFlow}
            dataKey="waterFlow"
            color="#1e88e5" // Blue shade
            title="Water Flow (L/min)"
          />
          <SensorChart
            data={sensorHistory.lightIntensity}
            dataKey="lightIntensity"
            color="#388e3c" // Dark green
            title="Light Intensity (lx)"
          />
          <SensorChart
            data={sensorHistory.nutrientMix}
            dataKey="nutrientMix"
            color="#1976d2" // Blue
            title="Nutrient Mix (%)"
          />
        </Box>
      </Box>
    );
  }

  function SettingsView() {
    return (
      <Box sx={{ p: 3 }}>
        <Typography variant="h5" fontWeight={600} color={themeColors.primaryGreen}>
          Settings
        </Typography>
        <Typography mt={2}>Settings options will go here.</Typography>
      </Box>
    );
  }

  function AnalyticsView() {
    return (
      <Box sx={{ p: 3 }}>
        <Typography variant="h5" fontWeight={600} color={themeColors.primaryGreen}>
          Analytics
        </Typography>
        <Typography mt={2}>Advanced analytics and reports will appear here.</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ display: "flex" }}>
      <CssBaseline />
      <AppBar
        position="fixed"
        sx={{
          zIndex: (theme) => theme.zIndex.drawer + 1,
          backgroundColor: themeColors.primaryGreen,
        }}
      >
        <Toolbar sx={{ display: "flex", justifyContent: "space-between" }}>
          {isMobile && (
            <IconButton
              color="inherit"
              edge="start"
              onClick={() => setMobileOpen(true)}
              aria-label="open drawer"
            >
              <MenuIcon />
            </IconButton>
          )}
          <Typography variant="h6" noWrap component="div">
            EcoFarm Hydroponic Dashboard
          </Typography>
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            {/* Could add user profile icon or notifications here in future */}
          </Box>
        </Toolbar>
      </AppBar>

      {/* Sidebar Drawer */}
      <Box
        component="nav"
        sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}
        aria-label="navigation folders"
      >
        {/* Temporary drawer on mobile */}
        {isMobile && (
          <Drawer
            variant="temporary"
            open={mobileOpen}
            onClose={() => setMobileOpen(false)}
            ModalProps={{ keepMounted: true }}
            sx={{
              "& .MuiDrawer-paper": {
                width: drawerWidth,
              },
            }}
          >
            {drawer}
          </Drawer>
        )}
        {/* Permanent drawer on desktop/tablet */}
        {!isMobile && (
          <Drawer
            variant="permanent"
            sx={{
              "& .MuiDrawer-paper": {
                width: drawerWidth,
                boxSizing: "border-box",
              },
            }}
            open
          >
            {drawer}
          </Drawer>
        )}
      </Box>

      {/* Main content */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          mt: 8,
          minHeight: "100vh",
          backgroundColor: themeColors.lightGray,
        }}
      >
        {selectedNav === "dashboard" && <DashboardView />}
        {selectedNav === "settings" && <SettingsView />}
        {selectedNav === "analytics" && <AnalyticsView />}
      </Box>
    </Box>
  );
};

export default HydroponicDashboard;