class FrontendController < ActionController::API
  def show
    index = Rails.public_path.join("index.html")
    unless index.file?
      return render json: { error: "Frontend build is missing. Use Vite in development or build the production image." }, status: :service_unavailable
    end

    response.headers["Cache-Control"] = "no-cache"
    send_file index, type: "text/html", disposition: "inline"
  end
end
