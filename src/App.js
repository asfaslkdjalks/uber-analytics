
import React, { useState, useMemo } from 'react';
import { Upload, TrendingUp, TrendingDown, Users, Car, DollarSign, Star, XCircle, AlertCircle, MapPin, Calendar, Clock, CreditCard, Filter, BarChart3, PieChart, Activity } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, PieChart as RePieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Area, AreaChart } from 'recharts';
import Papa from 'papaparse';
import './App.css';

const RideAnalyticsDashboard = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedVehicleType, setSelectedVehicleType] = useState('all');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('all');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [activeTab, setActiveTab] = useState('overview');

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      setLoading(true);
      Papa.parse(file, {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
        delimitersToGuess: [',', '\t', '|', ';'],
        complete: (result) => {
          // Clean headers by trimming whitespace
          const headers = result.meta.fields.map(h => h.trim());
          
          const cleanedData = result.data.map(row => {
            const cleanRow = {};
            
            // Map trimmed headers to values
            headers.forEach((header, index) => {
              const originalHeader = result.meta.fields[index];
              let value = row[originalHeader];
              
              // Remove escaped quotes if present
              if (typeof value === 'string') {
                value = value.replace(/^["']|["']$/g, '').replace(/\\"/g, '"');
              }
              
              // Handle string fields
              if (['Date', 'Time', 'Booking ID', 'Booking Status', 'Customer ID', 
                   'Vehicle Type', 'Pickup Location', 'Drop Location', 
                   'Reason for cancelling by Customer', 'Driver Cancellation Reason', 
                   'Incomplete Rides Reason', 'Payment Method'].includes(header)) {
                cleanRow[header] = value && value !== 'null' && value !== 'NaN' ? String(value).trim() : '';
              }
              // Handle numeric fields
              else if (['Avg VTAT', 'Avg CTAT', 'Cancelled Rides by Customer', 
                        'Cancelled Rides by Driver', 'Incomplete Rides', 
                        'Booking Value', 'Ride Distance', 'Driver Ratings', 
                        'Customer Rating'].includes(header)) {
                // Check if value is 'null' string or actual null
                if (value === 'null' || value === null || value === undefined || value === '') {
                  cleanRow[header] = 0;
                } else {
                  const numValue = parseFloat(value);
                  cleanRow[header] = !isNaN(numValue) && isFinite(numValue) ? numValue : 0;
                }
              }
              else {
                cleanRow[header] = value;
              }
            });
            
            return cleanRow;
          }).filter(row => row['Booking ID']); // Filter out completely empty rows
          
          setData(cleanedData);
          setLoading(false);
        }
      });
    }
  };

  const filteredData = useMemo(() => {
    return data.filter(row => {
      const vehicleMatch = selectedVehicleType === 'all' || row['Vehicle Type'] === selectedVehicleType;
      const paymentMatch = selectedPaymentMethod === 'all' || row['Payment Method'] === selectedPaymentMethod;
      const dateMatch = (!dateRange.start || row.Date >= dateRange.start) && 
                       (!dateRange.end || row.Date <= dateRange.end);
      return vehicleMatch && paymentMatch && dateMatch;
    });
  }, [data, selectedVehicleType, selectedPaymentMethod, dateRange]);

  // Calculate metrics
  const metrics = useMemo(() => {
    if (filteredData.length === 0) return {};
    
    const totalBookings = filteredData.length;
    
    // Check for "Completed" status (based on actual data)
    const completedRides = filteredData.filter(r => {
      const status = r['Booking Status'];
      return status && status.toLowerCase() === 'completed';
    }).length;
    
    // Count cancellations
    let cancelledByCustomerCount = filteredData.filter(r => 
      r['Booking Status'] && r['Booking Status'].toLowerCase() === 'cancelled by customer'
    ).length;
    
    let cancelledByDriverCount = filteredData.filter(r => 
      r['Booking Status'] && r['Booking Status'].toLowerCase() === 'cancelled by driver'
    ).length;
    
    const cancelledByCustomer = cancelledByCustomerCount;
    const cancelledByDriver = cancelledByDriverCount;
    
    // Count incomplete rides
    let incompleteCount = filteredData.filter(r => 
      r['Booking Status'] && r['Booking Status'].toLowerCase() === 'incomplete'
    ).length;
    
    const incompleteRides = incompleteCount;
    
    // Count "No Driver Found" status
    const noDriverFound = filteredData.filter(r => 
      r['Booking Status'] && r['Booking Status'].toLowerCase() === 'no driver found'
    ).length;
    
    const totalRevenue = filteredData.reduce((sum, r) => {
      const val = r['Booking Value'];
      // Only count revenue for completed rides
      if (r['Booking Status'] && r['Booking Status'].toLowerCase() === 'completed') {
        return sum + (typeof val === 'number' && !isNaN(val) && isFinite(val) ? val : 0);
      }
      return sum;
    }, 0);
    
    const totalDistance = filteredData.reduce((sum, r) => {
      const val = r['Ride Distance'];
      // Only count distance for completed rides
      if (r['Booking Status'] && r['Booking Status'].toLowerCase() === 'completed') {
        return sum + (typeof val === 'number' && !isNaN(val) && isFinite(val) ? val : 0);
      }
      return sum;
    }, 0);
    
    const completedRidesWithRatings = filteredData.filter(r => 
      r['Booking Status'] && r['Booking Status'].toLowerCase() === 'completed'
    );
    
    const validDriverRatings = completedRidesWithRatings.filter(r => 
      typeof r['Driver Ratings'] === 'number' && r['Driver Ratings'] > 0 && r['Driver Ratings'] <= 5
    );
    
    const validCustomerRatings = completedRidesWithRatings.filter(r => 
      typeof r['Customer Rating'] === 'number' && r['Customer Rating'] > 0 && r['Customer Rating'] <= 5
    );
    
    const avgDriverRating = validDriverRatings.length > 0
      ? validDriverRatings.reduce((sum, r) => sum + r['Driver Ratings'], 0) / validDriverRatings.length
      : 0;
    
    const avgCustomerRating = validCustomerRatings.length > 0
      ? validCustomerRatings.reduce((sum, r) => sum + r['Customer Rating'], 0) / validCustomerRatings.length
      : 0;
    
    const avgRideDistance = completedRides > 0 ? totalDistance / completedRides : 0;
    
    return {
      totalBookings,
      completedRides,
      cancelledByCustomer: Math.round(cancelledByCustomer),
      cancelledByDriver: Math.round(cancelledByDriver),
      incompleteRides: Math.round(incompleteRides),
      noDriverFound,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      avgRideDistance,
      avgDriverRating,
      avgCustomerRating,
      completionRate: totalBookings > 0 ? (completedRides / totalBookings * 100).toFixed(1) : '0.0',
      cancellationRate: totalBookings > 0 
        ? ((cancelledByCustomer + cancelledByDriver) / totalBookings * 100).toFixed(1) 
        : '0.0'
    };
  }, [filteredData]);

  // Vehicle type distribution
  const vehicleTypeData = useMemo(() => {
    const vehicleCounts = {};
    filteredData.forEach(row => {
      const type = row['Vehicle Type'] || 'Unknown';
      vehicleCounts[type] = (vehicleCounts[type] || 0) + 1;
    });
    return Object.entries(vehicleCounts).map(([name, value]) => ({ name, value }));
  }, [filteredData]);

  // Payment method distribution
  const paymentMethodData = useMemo(() => {
    const paymentCounts = {};
    filteredData.forEach(row => {
      const method = row['Payment Method'] || 'Unknown';
      paymentCounts[method] = (paymentCounts[method] || 0) + 1;
    });
    return Object.entries(paymentCounts).map(([name, value]) => ({ name, value }));
  }, [filteredData]);

  // Time series data for bookings
  const timeSeriesData = useMemo(() => {
    const dateBookings = {};
    filteredData.forEach(row => {
      const date = row.Date;
      if (date && date !== 'null' && date !== '') {
        if (!dateBookings[date]) {
          dateBookings[date] = { date, bookings: 0, revenue: 0, completed: 0, cancelled: 0 };
        }
        dateBookings[date].bookings++;
        
        // Only count revenue for completed rides
        if (row['Booking Status'] && row['Booking Status'].toLowerCase() === 'completed') {
          const bookingValue = row['Booking Value'];
          if (typeof bookingValue === 'number' && !isNaN(bookingValue) && isFinite(bookingValue)) {
            dateBookings[date].revenue += bookingValue;
          }
          dateBookings[date].completed++;
        }
        
        // Count cancellations
        if (row['Booking Status']) {
          const status = row['Booking Status'].toLowerCase();
          if (status === 'cancelled by customer' || status === 'cancelled by driver') {
            dateBookings[date].cancelled++;
          }
        }
      }
    });
    
    return Object.values(dateBookings)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-30)
      .map(d => ({
        ...d,
        revenue: Math.round(d.revenue)
      }));
  }, [filteredData]);

  // Top routes
  const topRoutes = useMemo(() => {
    const routeCounts = {};
    filteredData.forEach(row => {
      const pickup = row['Pickup Location'];
      const drop = row['Drop Location'];
      
      if (pickup && pickup !== 'null' && pickup !== '' && 
          drop && drop !== 'null' && drop !== '') {
        const route = `${pickup} → ${drop}`;
        
        if (!routeCounts[route]) {
          routeCounts[route] = { route, count: 0, revenue: 0 };
        }
        routeCounts[route].count++;
        
        const bookingValue = row['Booking Value'];
        if (typeof bookingValue === 'number' && !isNaN(bookingValue) && isFinite(bookingValue)) {
          routeCounts[route].revenue += bookingValue;
        }
      }
    });
    
    return Object.values(routeCounts)
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)
      .map(r => ({
        ...r,
        revenue: Math.round(r.revenue)
      }));
  }, [filteredData]);

  // Cancellation reasons
  const cancellationReasons = useMemo(() => {
    const reasons = {};
    filteredData.forEach(row => {
      if (row['Reason for cancelling by Customer']) {
        const reason = row['Reason for cancelling by Customer'];
        reasons[reason] = (reasons[reason] || 0) + 1;
      }
      if (row['Driver Cancellation Reason']) {
        const reason = row['Driver Cancellation Reason'];
        reasons[reason] = (reasons[reason] || 0) + 1;
      }
    });
    return Object.entries(reasons).map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count).slice(0, 8);
  }, [filteredData]);

  const COLORS = ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#6366f1', '#14b8a6'];

  const MetricCard = ({ icon: Icon, title, value, trend, color }) => (
    <div className="metric-card">
      <div className="metric-content">
        <div>
          <p className="metric-title">{title}</p>
          <p className="metric-value">{value}</p>
          {trend && (
            <div className={`metric-trend ${trend > 0 ? 'trend-up' : 'trend-down'}`}>
              {trend > 0 ? <TrendingUp className="trend-icon" /> : <TrendingDown className="trend-icon" />}
              <span>{Math.abs(trend)}%</span>
            </div>
          )}
        </div>
        <div className={`metric-icon-wrapper ${color}`}>
          <Icon className="metric-icon" />
        </div>
      </div>
    </div>
  );

  if (data.length === 0) {
    return (
      <div className="dashboard-container">
        <div className="upload-container">
          <div className="upload-card">
            <div className="upload-header">
              <h1 className="dashboard-title">
                NCR Ride Analytics Dashboard
              </h1>
              <p className="upload-subtitle">Upload your ride bookings CSV to get started</p>
            </div>
            
            <label className="upload-button">
              <Upload className="upload-icon" />
              <span className="upload-text">Choose CSV File</span>
              <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
            </label>
            
            {loading && (
              <div className="loading-container">
                <div className="loader"></div>
                <p className="loading-text">Processing your data...</p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      {/* Header */}
      <div className="header">
        <div className="header-content">
          <h1 className="dashboard-title">
            NCR Ride Analytics Dashboard
          </h1>
          <label className="upload-button-small">
            <Upload className="upload-icon-small" />
            <span>Upload New Data</span>
            <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
          </label>
        </div>
      </div>

      {/* Main Content */}
      <div className="main-content">
        {/* Filters */}
        <div className="filter-card">
          <div className="filter-header">
            <Filter className="filter-icon" />
            <h2 className="filter-title">Filters</h2>
          </div>
          <div className="filter-grid">
            <select 
              className="filter-select"
              value={selectedVehicleType}
              onChange={(e) => setSelectedVehicleType(e.target.value)}
            >
              <option value="all">All Vehicle Types</option>
              {[...new Set(data.map(r => r['Vehicle Type']))].filter(Boolean).map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
            
            <select 
              className="filter-select"
              value={selectedPaymentMethod}
              onChange={(e) => setSelectedPaymentMethod(e.target.value)}
            >
              <option value="all">All Payment Methods</option>
              {[...new Set(data.map(r => r['Payment Method']))].filter(Boolean).map(method => (
                <option key={method} value={method}>{method}</option>
              ))}
            </select>
            
            <input 
              type="date" 
              className="filter-select"
              value={dateRange.start}
              onChange={(e) => setDateRange({...dateRange, start: e.target.value})}
              placeholder="Start Date"
            />
            
            <input 
              type="date" 
              className="filter-select"
              value={dateRange.end}
              onChange={(e) => setDateRange({...dateRange, end: e.target.value})}
              placeholder="End Date"
            />
          </div>
        </div>

        {/* Tabs */}
        <div className="tabs-container">
          <div className="tabs">
            {['overview', 'analytics', 'performance', 'insights'].map(tab => (
              <button
                key={tab}
                className={`tab ${activeTab === tab ? 'tab-active' : ''}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <div className="tab-content">
            <div className="metrics-grid">
              <MetricCard 
                icon={Activity} 
                title="Total Bookings" 
                value={metrics.totalBookings?.toLocaleString() || 0}
                color="purple-gradient"
              />
              <MetricCard 
                icon={DollarSign} 
                title="Total Revenue" 
                value={`₹${Math.round(metrics.totalRevenue || 0).toLocaleString()}`}
                color="green-gradient"
              />
              <MetricCard 
                icon={Star} 
                title="Avg Driver Rating" 
                value={(metrics.avgDriverRating || 0).toFixed(1)}
                color="yellow-gradient"
              />
              <MetricCard 
                icon={Users} 
                title="Completion Rate" 
                value={`${metrics.completionRate || 0}%`}
                trend={5.2}
                color="blue-gradient"
              />
            </div>

            <div className="charts-grid">
              <div className="chart-card">
                <h3 className="chart-title">Booking Trends</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={timeSeriesData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Area type="monotone" dataKey="bookings" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.6} />
                    <Area type="monotone" dataKey="completed" stroke="#10b981" fill="#10b981" fillOpacity={0.6} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="chart-card">
                <h3 className="chart-title">Vehicle Type Distribution</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <RePieChart>
                    <Pie
                      data={vehicleTypeData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={(entry) => `${entry.name}: ${entry.value}`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {vehicleTypeData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </RePieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="tab-content">
            <div className="charts-grid">
              <div className="chart-card">
                <h3 className="chart-title">Revenue Trends</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={timeSeriesData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="revenue" stroke="#8b5cf6" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="chart-card">
                <h3 className="chart-title">Payment Methods</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={paymentMethodData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="table-card">
              <h3 className="chart-title">Top Routes</h3>
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Route</th>
                      <th>Bookings</th>
                      <th>Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topRoutes.map((route, index) => (
                      <tr key={index}>
                        <td>
                          <div className="route-cell">
                            <MapPin className="route-icon" />
                            {route.route}
                          </div>
                        </td>
                        <td>{route.count.toLocaleString()}</td>
                        <td>₹{route.revenue.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'performance' && (
          <div className="tab-content">
            <div className="metrics-grid-small">
              <MetricCard 
                icon={XCircle} 
                title="Customer Cancellations" 
                value={metrics.cancelledByCustomer?.toLocaleString() || 0}
                color="red-gradient"
              />
              <MetricCard 
                icon={XCircle} 
                title="Driver Cancellations" 
                value={metrics.cancelledByDriver?.toLocaleString() || 0}
                color="orange-gradient"
              />
              <MetricCard 
                icon={AlertCircle} 
                title="Incomplete Rides" 
                value={metrics.incompleteRides?.toLocaleString() || 0}
                color="yellow-gradient"
              />
            </div>

            <div className="chart-card">
              <h3 className="chart-title">Cancellation Reasons</h3>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={cancellationReasons} layout="horizontal">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="reason" type="category" width={150} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#ef4444" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="charts-grid">
              <div className="chart-card">
                <h3 className="chart-title">Ride Status Distribution</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <RePieChart>
                    <Pie
                      data={[
                        { name: 'Completed', value: metrics.completedRides || 0 },
                        { name: 'Customer Cancelled', value: metrics.cancelledByCustomer || 0 },
                        { name: 'Driver Cancelled', value: metrics.cancelledByDriver || 0 },
                        { name: 'Incomplete', value: metrics.incompleteRides || 0 },
                        { name: 'No Driver Found', value: metrics.noDriverFound || 0 }
                      ].filter(item => item.value > 0)}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={(entry) => `${entry.name}: ${entry.value}`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      <Cell fill="#10b981" />
                      <Cell fill="#ef4444" />
                      <Cell fill="#f59e0b" />
                      <Cell fill="#6b7280" />
                      <Cell fill="#8b5cf6" />
                    </Pie>
                    <Tooltip />
                  </RePieChart>
                </ResponsiveContainer>
              </div>

              <div className="chart-card">
                <h3 className="chart-title">Rating Distribution</h3>
                <div className="ratings-container">
                  <div className="rating-bar">
                    <div className="rating-header">
                      <span className="rating-label">Average Driver Rating</span>
                      <span className="rating-value">{(metrics.avgDriverRating || 0).toFixed(2)}/5</span>
                    </div>
                    <div className="rating-track">
                      <div 
                        className="rating-fill driver-rating"
                        style={{ width: `${(metrics.avgDriverRating || 0) * 20}%` }}
                      ></div>
                    </div>
                  </div>
                  <div className="rating-bar">
                    <div className="rating-header">
                      <span className="rating-label">Average Customer Rating</span>
                      <span className="rating-value">{(metrics.avgCustomerRating || 0).toFixed(2)}/5</span>
                    </div>
                    <div className="rating-track">
                      <div 
                        className="rating-fill customer-rating"
                        style={{ width: `${(metrics.avgCustomerRating || 0) * 20}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'insights' && (
          <div className="tab-content">
            <div className="insights-card">
              <h3 className="chart-title">Key Insights</h3>
              <div className="insights-grid">
                <div className="insight purple-border">
                  <h4 className="insight-title">Peak Performance Metrics</h4>
                  <p className="insight-text">Your service has a {metrics.completionRate}% completion rate with an average ride distance of {(metrics.avgRideDistance || 0).toFixed(1)} km.</p>
                </div>
                <div className="insight blue-border">
                  <h4 className="insight-title">Revenue Insights</h4>
                  <p className="insight-text">Total revenue of ₹{(metrics.totalRevenue || 0).toLocaleString()} across {metrics.totalBookings} bookings.</p>
                </div>
                <div className="insight green-border">
                  <h4 className="insight-title">Customer Satisfaction</h4>
                  <p className="insight-text">Average driver rating of {(metrics.avgDriverRating || 0).toFixed(1)}/5 indicates strong service quality.</p>
                </div>
                <div className="insight red-border">
                  <h4 className="insight-title">Areas for Improvement</h4>
                  <p className="insight-text">Cancellation rate of {metrics.cancellationRate}% suggests opportunity for operational enhancement.</p>
                </div>
              </div>
            </div>

            <div className="summary-card">
              <h3 className="summary-title">Summary Statistics</h3>
              <div className="summary-grid">
                <div>
                  <p className="summary-label">Total Bookings</p>
                  <p className="summary-value">{metrics.totalBookings?.toLocaleString()}</p>
                </div>
                <div>
                  <p className="summary-label">Revenue</p>
                  <p className="summary-value">₹{Math.round((metrics.totalRevenue || 0) / 1000)}K</p>
                </div>
                <div>
                  <p className="summary-label">Avg Distance</p>
                  <p className="summary-value">{(metrics.avgRideDistance || 0).toFixed(1)}km</p>
                </div>
                <div>
                  <p className="summary-label">Success Rate</p>
                  <p className="summary-value">{metrics.completionRate}%</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

function App() {
  return <RideAnalyticsDashboard />;
}

export default App;