Rails.application.routes.draw do
  resources :time_slots
  # Define your application routes per the DSL in https://guides.rubyonrails.org/routing.html

  # Reveal health status on /up that returns 200 if the app boots with no exceptions, otherwise 500.
  # Can be used by load balancers and uptime monitors to verify that the app is live.
  get "up" => "rails/health#show", as: :rails_health_check

  # Keep SPA routes explicit so missing API endpoints/assets never return HTML.
  root "frontend#show"
  get "/about", to: "frontend#show"
  get "/calendar(/*path)", to: "frontend#show", format: false
end
