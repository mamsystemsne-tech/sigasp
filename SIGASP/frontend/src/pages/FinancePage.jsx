import React, { useState, useEffect } from 'react';
import { StatCard } from '../components/StatCard';
import AppLayout from "../layouts/AppLayout";
import { Panel } from '../components/Panel';
import { http } from '../services/httpClient';

const Card = ({ children, className = "" }) => (
  <div className={`bg-white rounded-lg shadow-lg p-6 ${className}`}>
    {children}
  </div>
);

const CardHeader = ({ children }) => (
  <div className="mb-4">
    {children}
  </div>
);

const CardTitle = ({ children, className = "" }) => (
  <h3 className={`text-lg font-semibold text-gray-900 ${className}`}>
    {children}
  </h3>
);

const CardContent = ({ children }) => (
  <div>
    {children}
  </div>
);

const Badge = ({ children, variant = "default", className = "" }) => {
  const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium";
  const variants = {
    default: "bg-blue-100 text-blue-800",
    secondary: "bg-gray-100 text-gray-800",
    destructive: "bg-red-100 text-red-800"
  };
  return (
    <span className={`${baseClasses} ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
};

const Button = ({ children, onClick, variant = "default", className = "" }) => {
  const baseClasses = "inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md";
  const variants = {
    default: "text-white bg-blue-600 hover:bg-blue-700",
    outline: "border-gray-300 text-gray-700 bg-white hover:bg-gray-50"
  };
  return (
    <button
      className={`${baseClasses} ${variants[variant]} ${className}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
};

const Tabs = ({ children, value, onValueChange }) => (
  <div className="w-full">
    {children}
  </div>
);

const TabsList = ({ children, className = "" }) => (
  <div className={`flex space-x-1 bg-gray-100 p-1 rounded-lg ${className}`}>
    {children}
  </div>
);

const TabsTrigger = ({ children, value, className = "" }) => (
  <button
    className={`px-3 py-2 text-sm font-medium rounded-md transition-colors ${
      value === 'active' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'
    } ${className}`}
    onClick={() => {}} // This would be handled by parent
  >
    {children}
  </button>
);

const TabsContent = ({ children, value }) => (
  <div className="mt-6">
    {children}
  </div>
);

const Alert = ({ children, className = "" }) => (
  <div className={`bg-yellow-50 border border-yellow-200 rounded-md p-4 ${className}`}>
    {children}
  </div>
);

const AlertDescription = ({ children }) => (
  <div className="text-sm text-yellow-800">
    {children}
  </div>
);

const Progress = ({ value, className = "" }) => (
  <div className={`w-full bg-gray-200 rounded-full h-2 ${className}`}>
    <div
      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
      style={{ width: `${Math.min(value, 100)}%` }}
    />
  </div>
);

const FinancePage = () => {
  const [summary, setSummary] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [cashFlow, setCashFlow] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    loadFinanceData();
  }, []);

  const loadFinanceData = async () => {
    try {
      setLoading(true);
      const [summaryRes, metricsRes, cashFlowRes, alertsRes] = await Promise.all([
        http.get('/api/finance/summary'),
        http.get('/api/finance/metrics'),
        http.get('/api/finance/cash-flow'),
        http.get('/api/finance/alerts')
      ]);

      setSummary(summaryRes);
      setMetrics(metricsRes);
      setCashFlow(cashFlowRes);
      setAlerts(alertsRes.alerts || []);
    } catch (err) {
      setError('Erreur lors du chargement des données financières');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR'
    }).format(amount);
  };

  const formatPercent = (value) => {
    return `${value.toFixed(1)}%`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert className="m-4">
        <div className="text-yellow-600">⚠️</div>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return (
    <AppLayout
      title="Finance"
      description="Suivi des revenus, dépenses, budgets et trésorerie de l'organisation."
      actions={
        <button
          onClick={loadFinanceData}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
        >
          Actualiser
        </button>
      }
    >
      <Panel className="space-y-6">
        <div className="space-y-6">
        {/* Navigation Tabs */}
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {[
              { id: 'overview', label: 'Aperçu' },
              { id: 'metrics', label: 'Métriques' },
              { id: 'cashflow', label: 'Trésorerie' },
              { id: 'alerts', label: 'Alertes' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* KPIs principaux */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                label="Revenus totaux"
                value={formatCurrency(summary?.totals?.completedAmount || 0)}
                accent="bg-green-500"
              />
              <StatCard
                label="En attente"
                value={formatCurrency(summary?.totals?.pendingAmount || 0)}
                accent="bg-yellow-500"
              />
              <StatCard
                label="Budgets actifs"
                value={summary?.budgetOverview?.length || 0}
                accent="bg-blue-500"
              />
              <StatCard
                label="Alertes"
                value={alerts.length}
                accent="bg-red-500"
              />
            </div>

            {/* Budgets overview */}
            <Card>
              <CardHeader>
                <CardTitle>Aperçu des budgets</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {summary?.budgetOverview?.map((budget) => (
                    <div key={budget.id} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <p className="text-sm font-medium">{budget.name}</p>
                          <p className="text-xs text-gray-500">{budget.category}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium">
                            {formatCurrency(budget.spentAmount)} / {formatCurrency(budget.allocatedAmount)}
                          </p>
                          <p className="text-xs text-gray-500">
                            {formatCurrency(budget.remainingAmount)} restant
                          </p>
                        </div>
                      </div>
                      <Progress
                        value={(budget.spentAmount / budget.allocatedAmount) * 100}
                        className="h-2"
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Recent payments */}
            <Card>
              <CardHeader>
                <CardTitle>Paiements récents</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {summary?.recentPayments?.map((payment) => (
                    <div key={payment.id} className="flex items-center justify-between">
                      <div className="space-y-1">
                        <p className="text-sm font-medium">{payment.reference}</p>
                        <p className="text-xs text-gray-500">
                          {payment.method} • {new Date(payment.paidAt).toLocaleDateString('fr-FR')}
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge variant={payment.status === 'COMPLETED' ? 'default' : 'secondary'}>
                          {payment.status}
                        </Badge>
                        <p className="text-sm font-medium">{formatCurrency(payment.amount)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'metrics' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <StatCard
              label="Revenus"
              value={formatCurrency(metrics?.revenue || 0)}
              accent="bg-green-500"
            />
            <StatCard
              label="Dépenses"
              value={formatCurrency(metrics?.expense || 0)}
              accent="bg-red-500"
            />
            <StatCard
              label="Résultat"
              value={formatCurrency(metrics?.profit || 0)}
              accent={metrics?.profit >= 0 ? "bg-green-500" : "bg-red-500"}
            />
            <StatCard
              label="Budget total"
              value={formatCurrency(metrics?.totalBudget || 0)}
              accent="bg-blue-500"
            />
            <StatCard
              label="Dépensé"
              value={formatCurrency(metrics?.totalSpent || 0)}
              accent="bg-orange-500"
            />
            <StatCard
              label="Restant"
              value={formatCurrency(metrics?.budgetRemaining || 0)}
              accent="bg-purple-500"
            />
          </div>
        )}

        {activeTab === 'cashflow' && (
          <Card>
            <CardHeader>
              <CardTitle>Projection de trésorerie</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {cashFlow?.projection?.map((month) => (
                  <div key={month.month} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="space-y-1">
                      <p className="text-sm font-medium">
                        {new Date(month.month + '-01').toLocaleDateString('fr-FR', {
                          year: 'numeric',
                          month: 'long'
                        })}
                      </p>
                      <div className="flex gap-4 text-xs text-gray-500">
                        <span>Entrées: {formatCurrency(month.incoming)}</span>
                        <span>Sorties: {formatCurrency(month.outgoing)}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`text-lg font-bold ${month.net >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {month.net >= 0 ? '+' : ''}{formatCurrency(month.net)}
                      </div>
                      <p className="text-xs text-gray-500">Flux net</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === 'alerts' && (
          <Card>
            <CardHeader>
              <CardTitle>Alertes financières</CardTitle>
            </CardHeader>
            <CardContent>
              {alerts.length === 0 ? (
                <p className="text-gray-500">Aucune alerte active</p>
              ) : (
                <div className="space-y-4">
                  {alerts.map((alert, index) => (
                    <Alert key={index} className={alert.severity === 'HIGH' ? 'border-red-200 bg-red-50' : 'border-yellow-200 bg-yellow-50'}>
                      <div className="text-red-500">⚠️</div>
                      <AlertDescription>
                        <div className="space-y-1">
                          <p className="font-medium">{alert.title}</p>
                          <p className="text-sm">{alert.message}</p>
                          <Badge variant={alert.severity === 'HIGH' ? 'destructive' : 'secondary'}>
                            {alert.severity}
                          </Badge>
                        </div>
                      </AlertDescription>
                    </Alert>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
      </Panel>
    </AppLayout>
  );
};

export default FinancePage;
