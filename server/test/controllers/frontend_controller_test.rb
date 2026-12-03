require "test_helper"
require "tmpdir"

class FrontendControllerTest < ActionDispatch::IntegrationTest
  test "frontend deep links serve the built app without caching HTML" do
    Dir.mktmpdir do |directory|
      index = Pathname.new(directory).join("index.html")
      index.write("<!doctype html><div id=\"root\"></div>")
      with_public_path(directory) do
        [ "/", "/about", "/calendar", "/calendar/create?date=2027-01-12", "/calendar/edit?id=1" ].each do |path|
          get path
          assert_response :success
          assert_equal "text/html", response.media_type
          assert_equal "no-cache", response.headers["Cache-Control"]
          assert_includes response.body, 'id="root"'
        end
      end
    end
  end

  test "missing frontend build reports service unavailable" do
    Dir.mktmpdir do |directory|
      with_public_path(directory) do
        get "/calendar"
        assert_response :service_unavailable
        assert_equal "application/json", response.media_type
      end
    end
  end

  test "missing API records return JSON rather than the SPA" do
    get "/time_slots/0", as: :json
    assert_response :not_found
    assert_equal "application/json", response.media_type
    assert_equal "not_found", response.parsed_body.fetch("errors").first.fetch("code")
  end

  private

  def with_public_path(directory)
    original = Rails.application.paths["public"].to_a
    Rails.application.paths["public"] = directory
    yield
  ensure
    Rails.application.paths["public"] = original
  end
end
